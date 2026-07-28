import type { IdentityInstance } from './create-identity-instance'
import { currentSession } from './current-session'
import type { IdentityRequestContext, Principal } from './types'

// `currentPrincipal()` from the Identity Contract. Every Principal this
// phase can resolve is a `User` acting directly — no Organization/Access
// Control plugin exists yet (Phase 3+), and there's no Application tier to
// scope a Principal to (see types.ts's file header) — a Principal here is
// just `{ id, type: "user" }`.
export async function currentPrincipal(
  instance: IdentityInstance,
  ctx: IdentityRequestContext
): Promise<Principal | null> {
  const session = await currentSession(instance, ctx)
  if (!session) {
    return null
  }

  const context = await instance.$context
  const user = await context.internalAdapter.findUserById(session.principalId)
  if (!user || (user as { status?: string }).status !== 'ACTIVE') {
    return null
  }

  return { id: user.id, type: 'user' }
}
