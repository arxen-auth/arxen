export { createAuth } from './create-auth'
export type { AuthDatabase, CreateAuthOptions, Auth } from './create-auth'
export { createLocalApiRouter } from './local-api-router'
export type { LocalApiAuth } from './local-api-router'
export { createTestAuth } from './create-test-auth'
export type { TestAuth } from './create-test-auth'

export { createRegistry } from './create-registry'

export type { Contract } from './types/contract'
export type { PluginDefinition, PluginInitContext, PluginSchema } from './types/plugin'
export type { Manifest } from './types/manifest'
export type { Registry } from './types/registry'
export type { OnRegisterListener, OnPluginEnabledListener } from './types/lifecycle-hooks'

export { DuplicatePluginError } from './errors/duplicate-plugin-error'
export { UnknownPluginError } from './errors/unknown-plugin-error'
export { MissingRequiredPluginError } from './errors/missing-required-plugin-error'
export { PluginCycleError } from './errors/plugin-cycle-error'

// Identity is always on (see create-auth.ts) — its Contract types are part
// of `@arxen/core`'s own public surface, not something a consumer needs a
// separate package import for. The plugin's internal building blocks
// (`createIdentityInstance`, `registerUser`, `signOut`, etc. — see
// identity/index.ts) are deliberately not re-exported here: the sanctioned
// way to reach them is through a `createAuth()` call's returned `auth.api`,
// `auth.handler`, and `auth.contracts.identity`, not by constructing an
// Identity plugin by hand.
export type {
  AuthenticateCredentials,
  AuthenticatedSession,
  EmailPasswordCredentials,
  IdentityContract,
  IdentityRequestContext,
  IdentitySession,
  Principal,
  PrincipalType,
} from './identity/types'
