import type { IdentityInstance } from './create-identity-instance'

// Invalidates a session by deleting its row — a direct internal-adapter
// write, consistent with current-session.ts's direct internal-adapter read.
// Returns `true` if a session was actually invalidated, `false` if the
// token was already invalid/expired/unknown (never throws for that case —
// signing out of an already-invalid session isn't an error). Ported from
// Rykira's `sign-out.ts`; the `deleteMany({ where: { token } }).count > 0`
// check there becomes a `findSession` existence check here, since Better
// Auth's own `internalAdapter.deleteSession(token)` returns `void`, not an
// affected-row count.
export async function signOut(instance: IdentityInstance, token: string): Promise<boolean> {
  const context = await instance.$context
  const existing = await context.internalAdapter.findSession(token)
  if (!existing) {
    return false
  }

  await context.internalAdapter.deleteSession(token)
  return true
}
