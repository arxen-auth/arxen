import type { PluginDefinition } from '../types/plugin'
import { MissingRequiredPluginError } from '../errors/missing-required-plugin-error'

// A hard requirement that isn't satisfied fails Manifest resolution with a
// clear, named error — never a downstream null-pointer. See PRD 01,
// requirement 5.
export function validateHardRequirements(
  definitions: PluginDefinition[],
  enabledNames: ReadonlySet<string>
): void {
  for (const definition of definitions) {
    for (const requirement of definition.requires ?? []) {
      if (!enabledNames.has(requirement)) {
        throw new MissingRequiredPluginError(definition.name, requirement)
      }
    }
  }
}
