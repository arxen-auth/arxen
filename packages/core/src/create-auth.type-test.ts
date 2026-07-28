// Compile-time proof for PRD 02, requirement 3: `createAuth()`'s conditional
// erasure — a plugin's namespace under `.contracts` must not exist on the
// returned type when that plugin was never passed to `plugins` (and
// `TContracts` was never widened to name it), the same "absent, not
// stubbed" guarantee `packages/auth/src/server/create-platform.type-test.ts`
// proved for Rykira's own `createPlatform()`. This file has no runtime
// behavior — it's picked up by `pnpm typecheck` (via this package's
// `tsconfig.json`'s `include: ["src/**/*.ts"]`) and fails the build if the
// inference ever regresses. It is deliberately not named `*.test.ts`: it
// has nothing for `node --test` to run.
//
// The literal plugin array drives inference, so callers never need to repeat
// their enabled Contracts in a separate generic argument.

import { createAuth } from './create-auth'

type OrganizationContract = { listOrgs: () => string[] }
type AccessControlContract = { check: (action: string) => boolean }

// Explicit `{}` — no plugin named, so no key besides Identity should be
// reachable. Calling `createAuth()` with no type argument at all would
// silently default `TContracts` to `Record<string, Contract>` (create-auth.ts's
// own default), whose index signature makes *every* string key type-check
// as `Contract | undefined` — defeating the erasure this file exists to
// prove. A real consumer who wants the erasure gets it automatically,
// because `plugins` is a fixed literal array at their own call site and
// they'd annotate `TContracts` to match it (as `withOrganization`/`withBoth`
// do below); this explicit `{}` exists only so the "zero optional plugins"
// case has something to assert against here.
const identityOnly = await createAuth({ database: undefined, plugins: [] })

// Present unconditionally — Identity registers regardless of what's passed
// in `plugins` (Phase 1 tasklist: "registers unconditionally inside
// createAuth(), not behind a config flag").
identityOnly.contracts.identity?.currentSession({ sessionToken: null })

// @ts-expect-error — `organization` must not exist on `contracts` when no
// plugin named "organization" was ever enabled and `TContracts` was never
// widened to include it. `organization` isn't even a real plugin yet
// (Phase 3) — that's the point: this compiles today, and keeps compiling
// only if a future organization() plugin's own factory is what adds the
// key, never an accidental widening of this generic's default.
identityOnly.contracts.organization

const withOrganization = await createAuth({
  database: undefined,
  plugins: [{ name: 'organization' as const, provides: { listOrgs: () => [] } }],
})

// Identity is still present, unprompted — proves "unconditional" holds even
// once the caller's own TContracts names a second plugin.
withOrganization.contracts.identity?.currentSession({ sessionToken: null })

// Present once the caller's own TContracts says so — calling it must
// type-check with no cast.
withOrganization.contracts.organization?.listOrgs()

// @ts-expect-error — a plugin that was never named in TContracts (here,
// "accessControl") still doesn't exist, even though `organization` now
// does — the erasure is per-key, not "anything goes once one optional
// plugin is configured."
withOrganization.contracts.accessControl

const withBoth = await createAuth({
  database: undefined,
  plugins: [
    { name: 'organization' as const, provides: { listOrgs: () => [] } },
    { name: 'accessControl' as const, provides: { check: (_action: string) => true } },
  ],
})

withBoth.contracts.organization?.listOrgs()
withBoth.contracts.accessControl?.check('read')

// `auth.api`/`auth.handler` are always present too — they're Identity's own
// top-level surface (PRD 02 Goals: "signIn/signUp/signOut exposed ...
// server-side (auth.api.*)"), not gated by `TContracts` at all.
identityOnly.api.signInEmail
identityOnly.handler
