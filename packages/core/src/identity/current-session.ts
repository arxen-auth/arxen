import type { IdentityInstance } from './create-identity-instance'
import type { IdentityRequestContext, IdentitySession } from './types'

// `currentSession()` from the Identity Contract. Deliberately implemented as
// a direct read through Better Auth's own internal adapter
// (`$context.internalAdapter.findSession`) rather than its HTTP-shaped
// `auth.api.getSession` — that API expects a cookie/header-bearing request
// object, which doesn't exist for every caller of this Contract method (a
// backend-to-backend service-token check, for instance). Ported from
// Rykira's `current-session.ts`, whose own rationale was the same; what
// changes is *how* the direct read happens — Rykira read through a
// `applicationId`-scoped Prisma Client Extension it had a raw client for
// (`create-identity-scoped-client.ts`, dropped this phase, see PRD 02 Reuse
// source). `createAuth({ database })` only ever hands this package an
// opaque Better Auth adapter, not a raw client to query directly, so the
// direct read goes through Better Auth's own `internalAdapter` instead —
// the one non-HTTP query surface guaranteed to exist no matter what
// `database` adapter the consumer supplied.
export async function currentSession(
  instance: IdentityInstance,
  ctx: IdentityRequestContext
): Promise<IdentitySession | null> {
  if (!ctx.sessionToken) {
    return null
  }

  const context = await instance.$context
  const found = await context.internalAdapter.findSession(ctx.sessionToken)

  if (!found || found.session.expiresAt.getTime() <= Date.now()) {
    return null
  }

  const { session } = found
  return { id: session.id, principalId: session.userId, expiresAt: session.expiresAt }
}
