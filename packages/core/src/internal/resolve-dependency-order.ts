import type { PluginDefinition } from '../types/plugin'
import { PluginCycleError } from '../errors/plugin-cycle-error'

// Topologically sorts the enabled plugin definitions so that every plugin's
// `init` runs only after every plugin it `requires` or lists as `optional`
// has already initialized (when that dependency is itself part of this
// process's enabled set).
export function resolveDependencyOrder(definitions: PluginDefinition[]): PluginDefinition[] {
  const byName = new Map(definitions.map((definition) => [definition.name, definition]))
  const visited = new Set<string>()
  const visiting = new Set<string>()
  const ordered: PluginDefinition[] = []

  function visit(name: string, path: string[]): void {
    if (visited.has(name)) return
    if (visiting.has(name)) {
      throw new PluginCycleError([...path, name])
    }

    const definition = byName.get(name)
    // Not part of the enabled set — hard-requirement validation (a separate
    // step) is what decides whether that's actually an error.
    if (!definition) return

    visiting.add(name)
    const dependencies = [...(definition.requires ?? []), ...(definition.optional ?? [])]
    for (const dependency of dependencies) {
      if (byName.has(dependency)) {
        visit(dependency, [...path, name])
      }
    }
    visiting.delete(name)
    visited.add(name)
    ordered.push(definition)
  }

  for (const definition of definitions) {
    visit(definition.name, [])
  }

  return ordered
}
