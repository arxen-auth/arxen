import type { Contract } from './types/contract'
import type { Manifest } from './types/manifest'
import type { PluginDefinition } from './types/plugin'
import { createRegistry } from './create-registry'
import { createIdentityPlugin } from './identity/register-identity-plugin'
import { toBetterAuthHandler } from './identity/to-better-auth-handler'
import type { IdentityInstance } from './identity/create-identity-instance'
import type { IdentityContract } from './identity/types'
import type { RegisterUserInput } from './identity/register-user'

// The database adapter shape is designed in Phase 2 (`packages/adapter-prisma`,
// PRD 03 — Adapter & Schema CLI). It's opaque here on purpose: Phase 0 only
// needed somewhere to hold whatever's passed in, not to know its shape yet.
// Phase 1 still doesn't refine it — `createIdentityInstance` (identity/
// create-identity-instance.ts) hands this straight to Better Auth's own
// `database` option with a narrow, local cast at that one boundary, rather
// than widening this type to match.
export type AuthDatabase = unknown

export type CreateAuthOptions<TPlugins extends readonly PluginDefinition[] = PluginDefinition[]> = {
  database: AuthDatabase
  plugins: TPlugins
}

type UnionToIntersection<T> = (T extends unknown ? (value: T) => void : never) extends (value: infer Result) => void
  ? Result
  : never

type ContractFromPlugin<TPlugin> = TPlugin extends PluginDefinition<infer TContract, any, any, infer TName>
    ? { [K in TName]: TContract }
    : never
type RawContractsFromPlugins<TPlugins extends readonly PluginDefinition[]> = UnionToIntersection<ContractFromPlugin<TPlugins[number]>>
type ContractsFromPlugins<TPlugins extends readonly PluginDefinition[]> = RawContractsFromPlugins<TPlugins> extends Record<string, Contract>
  ? RawContractsFromPlugins<TPlugins>
  : {}

type ClientFromPlugin<TPlugin> = TPlugin extends PluginDefinition<any, any, infer TClient> ? TClient : never
type RawClientsFromPlugins<TPlugins extends readonly PluginDefinition[]> = UnionToIntersection<ClientFromPlugin<TPlugins[number]>>
type ClientsFromPlugins<TPlugins extends readonly PluginDefinition[]> = RawClientsFromPlugins<TPlugins> extends object
  ? RawClientsFromPlugins<TPlugins>
  : {}

// Every `Auth` carries the Identity Contract in its `contracts` — Identity
// is always on (PRD 02, requirement 2), so `TContracts` is always widened
// with it here rather than left to each caller to remember to include.
export type Auth<TContracts extends Record<string, Contract> = Record<string, Contract>, TClient extends object = object> = Manifest<
  TContracts & { identity: IdentityContract }
> & {
  database: AuthDatabase
  // The configured plugin definitions are retained as tooling metadata.
  // Runtime callers should use contracts; the CLI uses schemas to generate
  // Prisma's Arxen-owned block without trying to statically analyse auth.ts.
  plugins: PluginDefinition[]
  // Better Auth's own mountable handler for this process's one Identity
  // instance — Express-shaped (`(req, res) => Promise<void>`). PRD 02,
  // Goals: "A mountable handler (auth.handler) for Express."
  handler: ReturnType<typeof toBetterAuthHandler>
  // Fetch-compatible Better Auth handler, used by @arxen/next's Route Handler
  // adapter. The Express-shaped `handler` above remains the primary v1 API.
  nextHandler: IdentityInstance['handler']
  // Better Auth's own `signInEmail`/`signUpEmail`/`signOut`/etc, exposed
  // directly. PRD 02, Goals: "signIn/signUp/signOut exposed both
  // server-side (auth.api.*) and via the client packages (Phase 9)."
  api: IdentityInstance['api']
} & { identity: { register: (input: RegisterUserInput) => Promise<import('./identity/types').AuthenticatedSession>; signOut: (token: string) => ReturnType<IdentityInstance['api']['signOut']> } } & TClient

// The public entry point (see docs/architecture/02a-plugin-kernel-and-contracts.md):
//
//   const auth = createAuth({
//     database: prismaAdapter(prisma),
//     plugins: [organization({ hierarchy: true }), accessControl({})],
//   });
//
// A thin wrapper over the registry's `resolveManifest`: every plugin in
// `plugins` is already fully configured by its own factory call (e.g.
// `organization({ hierarchy: true })` returns a ready `PluginDefinition`),
// so presence in the array is what "enables" it — there's no separate
// per-plugin config indirection the way Rykira's per-Application
// `ApplicationCapabilityConfig` needed, because there's exactly one
// `createAuth()` call, and therefore exactly one Manifest, per process.
//
// Identity is the one exception to "presence in `plugins` is what enables
// it": it's never passed in `plugins` at all (there's no `identity()`
// factory a consumer imports) — it's built and registered right here,
// unconditionally, ahead of every plugin the consumer did pass, since
// Identity has no `requires` and nothing about it is optional (Phase 1
// tasklist: "registers unconditionally inside createAuth(), not behind a
// config flag").
export function createAuth<const TPlugins extends readonly PluginDefinition[]>(
  options: CreateAuthOptions<TPlugins>
): Promise<Auth<ContractsFromPlugins<TPlugins>, ClientsFromPlugins<TPlugins>>>
export async function createAuth(
  options: CreateAuthOptions
): Promise<Auth> {
  const { database, plugins } = options
  const registry = createRegistry()

  // Identity extensions (currently @arxen/sso) have to be supplied at
  // Better Auth construction time, before the registry initializes plugins.
  const identity = createIdentityPlugin(database, plugins.flatMap((plugin) => plugin.identityPlugins ?? []))
  registry.registerPlugin(identity.plugin)

  for (const plugin of plugins) {
    registry.registerPlugin(plugin)
  }

  const enabledNames = [identity.plugin.name, ...plugins.map((plugin) => plugin.name)]
  const manifest = await registry.resolveManifest(enabledNames, database)
  const client = Object.assign({}, identity.plugin.client ?? {}, ...plugins.map((plugin) => plugin.client ?? {}))
  const clientsByPlugin = Object.fromEntries([identity.plugin, ...plugins].map((plugin) => [plugin.name, plugin.client]))
  for (const plugin of [identity.plugin, ...plugins]) {
    await plugin.bind?.({ contracts: manifest.contracts, clients: clientsByPlugin })
  }

  return {
    ...manifest,
    database,
    plugins: [identity.plugin, ...plugins],
    handler: toBetterAuthHandler(identity.instance),
    nextHandler: identity.instance.handler,
    api: identity.instance.api,
    ...client,
  }
}
