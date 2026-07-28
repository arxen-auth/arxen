import { betterAuth } from 'better-auth'
import { openAPI } from 'better-auth/plugins'
import { nextCookies } from 'better-auth/next-js'
import { passkey } from '@better-auth/passkey'
import type { AuthDatabase } from '../create-auth'

// One Better Auth instance per `createAuth()` call — not one per
// Application, because there's no Application tier (PRD 02, Reuse source).
// Rykira's own `create-identity-instance.ts` cached one instance per
// `applicationId` in a module-level `Map`, because one kernel/process
// served many hosted Applications and building an instance re-registers
// Better Auth's plugins/routes (cheap, but pointless to redo per request).
// That cache doesn't have an Arxen equivalent to key off of — `createAuth()`
// itself is only ever called once per process, so there is exactly one
// instance to build, and it's built exactly once, right here, as a plain
// function call with no memoization needed.
//
// Also unlike Rykira's version, this is synchronous, not `Promise`-wrapped:
// `buildBetterAuthInstance` there had to await `getApplicationIdentityConfig`
// (a Postgres read of `Application.capabilityConfig`) before it knew which
// providers to wire up. Arxen has no per-Application provider config to
// read — every provider this phase supports (email/password, Google OAuth,
// passkey) is either always on or gated purely by env vars, both available
// synchronously.
// Deliberately `ReturnType<typeof createIdentityInstance>`, not
// `ReturnType<typeof betterAuth>` — `betterAuth`'s own return type is
// generic over the *options* passed to it (its `additionalFields`,
// `plugins`, etc. all flow into the shape of `.api`/`.$Infer`), so anchoring
// this alias to the unparameterized `betterAuth` function type would widen
// it back to the generic default and lose everything
// `createIdentityInstance`'s own call actually configures (the `status`
// additionalField in particular). Anchoring to this function's own return
// type instead keeps `IdentityInstance` exactly as specific as what
// `betterAuth({...})` below actually infers.
export type IdentityInstance = ReturnType<typeof createIdentityInstance>

// The `database` option here is whatever `createAuth({ database })` was
// handed — already a fully-formed Better Auth adapter (e.g.
// `prismaAdapter(prisma)`, once `@arxen/adapter-prisma` exists in Phase 2),
// not a raw client this package wraps itself. Contrast Rykira's
// `create-identity-scoped-client.ts`, dropped entirely per the Phase 1
// tasklist: that file existed only to inject `applicationId` into every
// query Better Auth issued, which has no meaning when there's exactly one
// Application-equivalent per process.
export function createIdentityInstance(database: AuthDatabase, identityPlugins: unknown[] = []) {
  const plugins: unknown[] = []

  // Always on — exposes this instance's own interactive OpenAPI docs
  // (`/reference`) and spec (`/open-api/generate-schema`) once `auth.handler`
  // is mounted (see to-better-auth-handler.ts). Ported unchanged from
  // Rykira's `buildAuth`.
  plugins.push(openAPI())
  // Safe outside Next.js: Better Auth only dynamically accesses next/headers
  // while serving a Next request. This enables session-cookie refresh for
  // @arxen/next App Router consumers without making Next a core dependency.
  plugins.push(nextCookies())

  // Passkey is always wired this phase (PRD 02 Goals: "Better Auth wired
  // for email/password, OAuth (Google first), passkey") — unlike Rykira,
  // there's no per-Application `providers` list to gate it behind, since
  // that config surface (`ApplicationIdentityConfig`) has no Arxen
  // equivalent (ported list in the Phase 1 tasklist explicitly drops
  // `get-application-identity-config.ts`).
  plugins.push(
    passkey({
      rpID: process.env['PASSKEY_RP_ID'] || 'localhost',
      rpName: process.env['PASSKEY_RP_NAME'] || 'Arxen',
      origin: process.env['PASSKEY_ORIGIN'] || null,
    })
  )
  plugins.push(...identityPlugins)

  const googleClientId = process.env['GOOGLE_CLIENT_ID']
  const googleClientSecret = process.env['GOOGLE_CLIENT_SECRET']
  const googleEnabled = Boolean(googleClientId && googleClientSecret)

  if (!googleEnabled) {
    // Warn-not-fail, matching Rykira's own posture (PRD 02 Goals) — a
    // consumer who hasn't configured Google OAuth yet still gets a working
    // `createAuth()`, just without that one provider.
    // eslint-disable-next-line no-console
    console.warn(
      '[@arxen/core] GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET are not set — Google OAuth is disabled.'
    )
  }

  return betterAuth({
    secret: process.env['BETTER_AUTH_SECRET'],
    // `database` is opaque (`AuthDatabase = unknown`) until Phase 2 gives it
    // a real type — see create-auth.ts. Better Auth's own `database` option
    // accepts a Kysely-compatible pool/dialect or a `DBAdapterInstance`
    // (e.g. what `prismaAdapter(...)` returns); this cast is the one place
    // that boundary is bridged, deliberately narrow rather than widened
    // into `AuthDatabase` itself.
    database: database as Parameters<typeof betterAuth>[0]['database'],
    // Left at Better Auth's own default id generation, deliberately not
    // `generateId: false`. Rykira's own `create-identity-instance.ts` set
    // that, on the theory that Prisma's `@default(cuid())` (identity.prisma)
    // should own id generation instead. That reasoning doesn't transfer
    // cleanly here: `@arxen/adapter-prisma` (Phase 2) is only one of
    // possibly several future adapters ("don't paint the interface into a
    // Prisma-only corner unnecessarily" — Phase 2 tasklist), and
    // `generateId: false` silently produces `null` ids against any adapter
    // that doesn't itself default the column (verified directly: this
    // package's own tests, which migrate identity.prisma's models through
    // Better Auth's own schema-aware migration runner rather than Prisma,
    // fail with a not-null violation on `id` if this is set). Letting
    // Better Auth generate ids keeps the plugin correct against whatever
    // `database` a consumer supplies, at the cost of not matching Prisma's
    // own `@default(cuid())` column default byte-for-byte — identity.prisma
    // reflects this (its `id` fields have no `@default(...)`).
    emailAndPassword: {
      enabled: true,
      // Functional coverage only this phase — verification-email delivery
      // isn't built yet (PRD 02 non-goals).
      requireEmailVerification: false,
    },
    socialProviders: googleEnabled
      ? {
          google: {
            clientId: googleClientId as string,
            clientSecret: googleClientSecret as string,
          },
        }
      : undefined,
    user: {
      modelName: 'user',
      fields: {
        // Better Auth's field is `image`; our column (and the Domain
        // Model's field name) is `avatar` — see identity.prisma's file
        // header.
        image: 'avatar',
      },
      additionalFields: {
        // `User.status` (PRD 02, requirement 1) is ours, not Better Auth's
        // own schema — declared here so Better Auth's internal adapter
        // (`$context.internalAdapter.findUserById`/`findSession`, used by
        // current-principal.ts) selects and returns it like any other
        // column, instead of silently dropping it because it's unknown to
        // Better Auth's own field config.
        status: {
          type: 'string',
          required: false,
          defaultValue: 'ACTIVE',
          // Not settable through the public sign-up/update-user API surface
          // — suspension is an operator action, not something a user can
          // set on themselves.
          input: false,
        },
      },
    },
    session: {
      modelName: 'session',
    },
    account: {
      // Renamed to avoid colliding with a future platform-level `Account`
      // concept, matching identity.prisma's naming — see that file's header.
      modelName: 'identityAccount',
    },
    verification: {
      modelName: 'identityVerification',
    },
    // PluginDefinition keeps extensions opaque so @arxen/core does not take
    // a compile-time dependency on every optional Better Auth extension.
    plugins: plugins as any,
  })
}
