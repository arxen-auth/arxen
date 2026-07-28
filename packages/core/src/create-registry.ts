import type { PluginDefinition } from './types/plugin'
import type { Contract } from './types/contract'
import type { Manifest } from './types/manifest'
import type { Registry } from './types/registry'
import type { OnPluginEnabledListener, OnRegisterListener } from './types/lifecycle-hooks'
import { DuplicatePluginError } from './errors/duplicate-plugin-error'
import { UnknownPluginError } from './errors/unknown-plugin-error'
import { resolveDependencyOrder } from './internal/resolve-dependency-order'
import { validateHardRequirements } from './internal/validate-hard-requirements'

// Creates an isolated registry instance. `createAuth()` creates exactly one
// per call, registers every plugin passed to it, then resolves a Manifest
// once — see docs/architecture/02a-plugin-kernel-and-contracts.md. Ported
// from Rykira's `packages/kernel`'s `createKernel()`; renamed
// capability -> plugin. Rykira's per-Application config indirection
// (`ApplicationCapabilityConfig`) and its `onRequestStart`/`emitRequestStart`
// hooks are dropped, not ported — both existed only because one kernel
// instance served many hosted Applications. Arxen has exactly one Manifest
// per process, so `resolveManifest` takes the enabled plugin names
// directly.
export function createRegistry(): Registry {
  const registry = new Map<string, PluginDefinition>()
  const registerListeners = new Set<OnRegisterListener>()
  const pluginEnabledListeners = new Set<OnPluginEnabledListener>()

  function registerPlugin<TContract extends Contract = Contract>(
    definition: PluginDefinition<TContract>
  ): void {
    if (registry.has(definition.name)) {
      throw new DuplicatePluginError(definition.name)
    }
    registry.set(definition.name, definition as PluginDefinition)
    for (const listener of registerListeners) {
      listener(definition as PluginDefinition)
    }
  }

  async function resolveManifest<TContracts extends Record<string, Contract> = Record<string, Contract>>(
    enabledNames: string[],
    database: unknown = undefined
  ): Promise<Manifest<TContracts>> {
    const enabledNameSet = new Set(enabledNames)

    const enabledDefinitions: PluginDefinition[] = []
    for (const name of enabledNameSet) {
      const definition = registry.get(name)
      if (!definition) {
        throw new UnknownPluginError(name)
      }
      enabledDefinitions.push(definition)
    }

    // Hard-requirement violations are checked before anything initializes —
    // a partially-initialized plugin is worse than an early failure.
    validateHardRequirements(enabledDefinitions, enabledNameSet)

    const initOrder = resolveDependencyOrder(enabledDefinitions)

    // Soft (optional) requirements are never validated: if the named
    // plugin isn't in `contracts` below, the consuming plugin's own `init`
    // is responsible for its documented fallback.
    const contracts: Partial<Record<string, Contract>> = {}
    for (const definition of initOrder) {
      if (definition.init) {
        await definition.init({ contracts, database })
      }
      if (definition.provides !== undefined) {
        contracts[definition.name] = definition.provides
      }
    }

    const manifest: Manifest<TContracts> = {
      hasPlugin: (name: string) => enabledNameSet.has(name) && registry.has(name),
      contracts: contracts as Partial<TContracts>,
    }

    for (const definition of initOrder) {
      for (const listener of pluginEnabledListeners) {
        listener({ name: definition.name, manifest })
      }
    }

    return manifest
  }

  function onRegister(listener: OnRegisterListener): void {
    registerListeners.add(listener)
  }

  function onPluginEnabled(listener: OnPluginEnabledListener): void {
    pluginEnabledListeners.add(listener)
  }

  return {
    registerPlugin,
    resolveManifest,
    onRegister,
    onPluginEnabled,
  }
}
