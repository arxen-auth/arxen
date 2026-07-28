import type { IncomingMessage, ServerResponse } from 'node:http'
import { toNodeHandler } from 'better-auth/node'
import type { IdentityInstance } from './create-identity-instance'

// The mounted handler types.ts's file header points to as the answer for
// OAuth/passkey ceremonies — multi-step, redirect/challenge-based flows
// `authenticate.ts`'s single `authenticate(credentials)` call can't cover.
// Also what makes the instance's `openAPI()` plugin (enabled unconditionally
// in create-identity-instance.ts) reachable over HTTP, and — per the Phase 1
// tasklist's exit criteria — the *only* other thing (besides `createAuth()`
// itself) a throwaway Express app needs to drive a full
// sign-up/sign-in/sign-out cycle purely over HTTP against Better Auth's own
// routes (`POST {basePath}/sign-up/email`, `/sign-in/email`, `/sign-out`,
// etc.), no direct function calls required.
//
// Simpler than Rykira's own `to-better-auth-handler.ts`: that file resolved
// a per-Application instance from an async cache (`getIdentityInstance`)
// before it could wrap it, so the whole function was `async`. This package
// is handed the instance directly — already fully built by the time
// `createAuth()` calls this — so there's nothing to await.
export function toBetterAuthHandler(
  instance: IdentityInstance
): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  return toNodeHandler(instance.handler)
}
