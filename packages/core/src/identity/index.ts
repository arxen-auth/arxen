// The Identity plugin's own barrel. Nothing here runs at import time (no
// Better Auth instance construction, no plugin registration) —
// `createIdentityPlugin` is an explicit call `create-auth.ts` makes, once,
// per `createAuth()` invocation. Importing this module is always
// side-effect-free. Mirrors the shape of Rykira's `packages/auth`'s
// `./core` barrel (`auth.ts`) — see that file for the export list this one
// adapts.

export { createIdentityPlugin } from './register-identity-plugin'
export type { IdentityPlugin } from './register-identity-plugin'

export { createIdentityInstance } from './create-identity-instance'
export type { IdentityInstance } from './create-identity-instance'

export { toBetterAuthHandler } from './to-better-auth-handler'

export { currentPrincipal } from './current-principal'
export { currentSession } from './current-session'
export { authenticate, AuthenticationFailedError } from './authenticate'
export { registerUser, RegistrationFailedError } from './register-user'
export type { RegisterUserInput } from './register-user'
export { signOut } from './sign-out'

export type {
  AuthenticateCredentials,
  AuthenticatedSession,
  EmailPasswordCredentials,
  IdentityContract,
  IdentityRequestContext,
  IdentitySession,
  Principal,
  PrincipalType,
} from './types'
