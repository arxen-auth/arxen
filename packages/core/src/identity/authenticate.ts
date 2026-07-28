import type { IdentityInstance } from './create-identity-instance'
import type { AuthenticateCredentials, AuthenticatedSession } from './types'

export class AuthenticationFailedError extends Error {
  constructor(reason: string) {
    super(`Authentication failed: ${reason}`)
    this.name = 'AuthenticationFailedError'
  }
}

// `authenticate(credentials)` from the Identity Contract. Email/password
// only this phase — see types.ts for why OAuth and passkey aren't reachable
// through this single call.
export async function authenticate(
  instance: IdentityInstance,
  credentials: AuthenticateCredentials
): Promise<AuthenticatedSession> {
  const result = await instance.api.signInEmail({
    body: { email: credentials.email, password: credentials.password },
    asResponse: false,
  })

  const token = result?.token
  if (!token) {
    throw new AuthenticationFailedError('invalid email or password')
  }

  // Better Auth's own sign-in response doesn't carry `expiresAt`/session
  // `id` in a stable shape across versions — read the row it just wrote
  // instead of trusting the response shape, same reasoning as
  // current-session.ts.
  const context = await instance.$context
  const found = await context.internalAdapter.findSession(token)
  if (!found) {
    throw new AuthenticationFailedError('session was not persisted')
  }

  const { session, user } = found
  return {
    session: { id: session.id, principalId: session.userId, expiresAt: session.expiresAt },
    user: {
      id: user.id,
      email: user.email,
      name: user.name ?? null,
      // Better Auth's canonical field name is `image` even though
      // create-identity-instance.ts maps it to the `avatar` DB column — the
      // field-name remap only affects storage, not the API surface.
      avatar: (user as { image?: string | null }).image ?? null,
      // Not read back from `user.status` here — email/password sign-in
      // doesn't itself check suspension this phase (only currentPrincipal
      // enforces it, for requests made after this one). Ported as-is from
      // Rykira's own `authenticate.ts`, which made the same call.
      status: 'ACTIVE',
    },
    token,
  }
}
