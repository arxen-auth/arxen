import { getMigrations } from 'better-auth/db/migration'
import { createIdentityInstance } from '../create-identity-instance'
import type { AuthDatabase } from '../../create-auth'

// Migrates Better Auth's own schema (user/session/identityAccount/
// identityVerification/passkey — see packages/core/prisma/identity.prisma)
// against `database`, using the exact same schema-relevant config
// (modelNames, additionalFields, plugins) `createIdentityInstance` builds
// for real. `arxen generate` / `arxen migrate` (Phase 2) is the real,
// consumer-facing way a project's schema gets created; that CLI doesn't
// exist yet, so this package's own tests drive Better Auth's migration
// runner directly instead — the same `better-auth/db/migration`'s
// `getMigrations` that `@better-auth/cli migrate` itself calls.
//
// Builds a throwaway `IdentityInstance` purely to read its resolved
// `.options` — the instance itself is discarded; the instance actually
// under test is a separate one `createAuth()` builds against the same
// `database`.
export async function migrateIdentitySchema(database: AuthDatabase): Promise<void> {
  const instance = createIdentityInstance(database)
  const { runMigrations } = await getMigrations(instance.options)
  await runMigrations()
}
