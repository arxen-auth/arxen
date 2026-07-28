import type { Contract } from './contract'

// Schema declarations are metadata only: the registry never interprets the
// Prisma text. Keeping it on the plugin definition lets tooling discover the
// schema required by the exact plugin instances passed to createAuth(), while
// leaving room for future adapters to add their own fragment formats.
export type PluginSchema = {
  prisma?: string
}

// Passed to a plugin's `init` hook once every plugin ahead of it in
// dependency order has already run. `contracts` only ever contains the
// Contracts of plugins that have resolved so far in this process's
// Manifest — a plugin must not assume one of its `optional` dependencies is
// present here.
export type PluginInitContext<TContracts extends Record<string, Contract> = Record<string, Contract>> = {
  contracts: Partial<TContracts>
  // Opaque to the kernel: individual plugins may support adapter-specific
  // database features without making @arxen/core Prisma-specific.
  database: unknown
}

/**
 * A late binding point for optional, public plugin clients.  Unlike `init`,
 * this runs after the whole Manifest has been resolved, so it must not be
 * used to publish contracts or establish dependencies.  It exists for
 * orchestration that is deliberately outside either participating plugin's
 * implementation (Hierarchy's assignment reconciliation is the first use).
 */
export type PluginBindContext = {
  contracts: Partial<Record<string, Contract>>
  clients: Record<string, object | undefined>
}

// What a plugin hands the registry when it registers itself. `provides` is
// the Contract this plugin publishes for others to consume (omit it if this
// plugin consumes Contracts but publishes none). `requires` is a hard
// dependency list — the registry refuses to activate this plugin unless
// every named plugin is also enabled (i.e. also passed into `createAuth()`).
// `optional` is a soft dependency list — absence never fails startup, it
// just means `Manifest.contracts.<name>` resolves to `undefined` and this
// plugin's own documented fallback behavior applies.
export type PluginDefinition<
  TContract extends Contract = Contract,
  TContracts extends Record<string, Contract> = Record<string, Contract>,
  TClient extends object = object,
  TName extends string = string,
> = {
  name: TName
  provides?: TContract
  requires?: string[]
  optional?: string[]
  schema?: PluginSchema
  /**
   * Better Auth extensions which must be installed while Identity is built.
   * This deliberately remains opaque to the kernel: only `createAuth()`
   * forwards these values to Better Auth. Enterprise SSO is the first
   * consumer; ordinary Arxen plugins never need this escape hatch.
   */
  identityPlugins?: unknown[]
  // Consumer-facing SDK contribution (for example `auth.organization`),
  // intentionally distinct from a cross-plugin Contract.
  client?: TClient
  init?: (ctx: PluginInitContext<TContracts>) => void | Promise<void>
  bind?: (ctx: PluginBindContext) => void | Promise<void>
}
