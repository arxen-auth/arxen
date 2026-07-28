import type { IdentityInstance } from './create-identity-instance'
import type { AuthenticatedSession } from './types'

export class RegistrationFailedError extends Error {
  constructor(reason: string) {
    super(`Registration failed: ${reason}`)
    this.name = 'RegistrationFailedError'
  }
}

export type RegisterUserInput = {
  email: string
  password: string
  name?: string
}

// Direct programmatic sign-up, for callers that already hold the built
// `IdentityInstance` (or, in this package, the plugin factory that builds
// one) and want to skip an HTTP round trip through `auth.handler`. Not part
// of the Identity Contract (types.ts) — same reasoning as Rykira's own
// `register-user.ts`, ported here field-for-field with `applicationId`
// dropped. Returns an already-signed-in session, since Better Auth signs a
// new user in immediately on successful sign-up.
export async function registerUser(
  instance: IdentityInstance,
  input: RegisterUserInput
): Promise<AuthenticatedSession> {
  const result = await instance.api.signUpEmail({
    body: { email: input.email, password: input.password, name: input.name ?? '' },
    asResponse: false,
  })

  const token = result?.token
  if (!token) {
    throw new RegistrationFailedError('email may already be registered')
  }

  const context = await instance.$context
  const found = await context.internalAdapter.findSession(token)
  if (!found) {
    throw new RegistrationFailedError('session was not persisted')
  }

  const { session, user } = found
  return {
    session: { id: session.id, principalId: session.userId, expiresAt: session.expiresAt },
    user: {
      id: user.id,
      email: user.email,
      name: user.name ?? null,
      avatar: (user as { image?: string | null }).image ?? null,
      status: 'ACTIVE',
    },
    token,
  }
}
