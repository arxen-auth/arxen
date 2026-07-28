import type { AuthDatabase } from '../create-auth'
import type { PluginDefinition } from '../types/plugin'
import { createIdentityInstance, type IdentityInstance } from './create-identity-instance'
import { authenticate } from './authenticate'
import { currentPrincipal } from './current-principal'
import { currentSession } from './current-session'
import { registerUser } from './register-user'
import { signOut } from './sign-out'
import type { IdentityContract } from './types'

export type IdentityPlugin = {
  plugin: PluginDefinition<IdentityContract, Record<string, import('../types/contract').Contract>, { identity: { register: (input: import('./register-user').RegisterUserInput) => ReturnType<typeof registerUser>; signOut: (token: string) => ReturnType<typeof signOut> } }, 'identity'>
  instance: IdentityInstance
}

// Builds the one static Identity Contract object (types.ts's file header)
// and the `PluginDefinition` wrapping it — `provides: identityContract`, no
// `requires` (PRD 02, requirement 2: the one plugin nothing else is a hard
// prerequisite for). Called exactly once, by `createAuth()` itself
// (create-auth.ts), never by a consumer directly — Identity has no
// enable/disable switch the way an optional plugin passed into `plugins`
// does; it's registered unconditionally, ahead of anything the consumer
// supplied.
//
// Ported from Rykira's `register-identity-capability.ts`, renamed
// capability -> plugin per Phase 0's vocabulary shift. Rykira's version
// exported a single static `identityContract` object built against a
// `Kernel` passed in at Application-startup time; there's no equivalent
// static object here because the Contract itself has to close over *this*
// `createAuth()` call's own `IdentityInstance` — there's no longer a
// `ctx.applicationId` argument on every Contract method for it to be
// resolved from at call time (see types.ts's file header).
export function createIdentityPlugin(database: AuthDatabase, identityPlugins?: unknown[]): IdentityPlugin {
  const instance = createIdentityInstance(database, identityPlugins)

  const contract: IdentityContract = {
    currentPrincipal: (ctx) => currentPrincipal(instance, ctx),
    currentSession: (ctx) => currentSession(instance, ctx),
    authenticate: (credentials) => authenticate(instance, credentials),
  }

  return {
    plugin: {
      name: 'identity',
      provides: contract,
      client: { identity: { register: (input) => registerUser(instance, input), signOut: (token) => signOut(instance, token) } },
    },
    instance,
  }
}
