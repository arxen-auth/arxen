// The Identity Contract's own types — see docs/architecture/02a-plugin-kernel-and-contracts.md:
//
//   currentPrincipal()        → { id, type: "user" }
//   currentSession()          → { id, principalId, expiresAt } | null
//   authenticate(credentials) → AuthenticatedSession
//
// The registry's `Contract` type (`../types/contract.ts`) is intentionally
// opaque (`Record<string, unknown>`) — it never knows these shapes. This
// file is where Identity, the one plugin that *provides* this Contract,
// defines what's actually inside it.
//
// Adapted from Rykira's `packages/auth/src/core/types.ts` (PRD 02, Reuse
// source). The one real divergence: Rykira's methods all took an explicit
// `applicationId` because one kernel instance served many hosted
// Applications sharing a single Contract object. Arxen has no Application
// tier — `createAuth()` builds exactly one Identity plugin, closed over
// exactly one Better Auth instance, per process — so every `applicationId`
// parameter Rykira threaded through is simply gone, not replaced by
// anything. `IdentityRequestContext` here carries only what's left:
// the caller's bearer session token, if any.

export type PrincipalType = 'user'

export type Principal = {
  id: string
  type: PrincipalType
}

export type IdentitySession = {
  id: string
  principalId: string
  expiresAt: Date
}

export type IdentityRequestContext = {
  // The bearer session token presented by the caller, if any. `null` when
  // resolving a principal/session outside of an authenticated request (e.g.
  // right after `authenticate` mints one, before it's been handed back to a
  // caller).
  sessionToken: string | null
}

export type EmailPasswordCredentials = {
  type: 'email-password'
  email: string
  password: string
}

// OAuth and passkey ceremonies are multi-step, redirect/challenge-based
// flows that don't fit a single `authenticate(credentials)` call — Better
// Auth's own mounted handler (`auth.handler`, see to-better-auth-handler.ts)
// serves those directly. `authenticate` covers the one credential type that
// *is* a single call: email/password. See PRD 02 for scope.
export type AuthenticateCredentials = EmailPasswordCredentials

export type AuthenticatedSession = {
  session: IdentitySession
  user: {
    id: string
    email: string
    name: string | null
    avatar: string | null
    status: 'ACTIVE' | 'SUSPENDED'
  }
  token: string
}

// The Identity Contract itself — what `packages/core` registers as
// `provides` when it registers the Identity plugin (unconditionally, inside
// `createAuth()`), and what every other plugin consumes through
// `Manifest.contracts.identity`, never through this plugin's internals
// directly.
export type IdentityContract = {
  currentPrincipal: (ctx: IdentityRequestContext) => Promise<Principal | null>
  currentSession: (ctx: IdentityRequestContext) => Promise<IdentitySession | null>
  authenticate: (credentials: AuthenticateCredentials) => Promise<AuthenticatedSession>
}
