import type { PluginDefinition } from './plugin'
import type { Contract } from './contract'
import type { Manifest } from './manifest'
import type { OnPluginEnabledListener, OnRegisterListener } from './lifecycle-hooks'

// The registry instance returned by `createRegistry()`. `createAuth()`
// creates exactly one of these per call, registers every plugin passed to
// it, then calls `resolveManifest` once. Renamed from Rykira's `Kernel` —
// same mechanics, single-process instead of one-per-Application.
export type Registry = {
  registerPlugin: <TContract extends Contract = Contract>(definition: PluginDefinition<TContract>) => void

  resolveManifest: <TContracts extends Record<string, Contract> = Record<string, Contract>>(
    enabledNames: string[],
    database?: unknown
  ) => Promise<Manifest<TContracts>>

  onRegister: (listener: OnRegisterListener) => void
  onPluginEnabled: (listener: OnPluginEnabledListener) => void
}
