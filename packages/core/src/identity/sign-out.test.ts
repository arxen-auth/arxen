import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createIdentityInstance } from './create-identity-instance'
import { registerUser } from './register-user'
import { signOut } from './sign-out'
import { currentSession } from './current-session'
import { startTestPostgres } from './test-support/start-test-postgres'
import { migrateIdentitySchema } from './test-support/migrate-identity-schema'

// Phase 1 tasklist: "Session expiry/invalidation on sign-out — port the test
// shape from packages/auth/src/core/sign-out.test.ts." Runs against a real,
// disposable local Postgres — see start-test-postgres.ts. Exercises the
// programmatic surface directly (registerUser/signOut/currentSession against
// a single `IdentityInstance`), not HTTP — contrast
// sign-up-sign-in-sign-out.test.ts, which drives the same underlying
// behavior through `auth.handler` instead.
test('signing out invalidates the session — currentSession no longer resolves it', async (t) => {
  const testPostgres = await startTestPostgres('sign-out')
  t.after(testPostgres.stop)
  await migrateIdentitySchema(testPostgres.pool)

  const instance = createIdentityInstance(testPostgres.pool)

  const { token } = await registerUser(instance, {
    email: `sign-out-${Date.now()}@example.com`,
    password: 'correct horse battery staple',
  })

  const beforeSignOut = await currentSession(instance, { sessionToken: token })
  assert.ok(beforeSignOut, 'session should be valid immediately after registration')

  const signedOut = await signOut(instance, token)
  assert.equal(signedOut, true)

  const afterSignOut = await currentSession(instance, { sessionToken: token })
  assert.equal(afterSignOut, null)

  // Signing out an already-invalidated token is a no-op, not an error.
  const secondSignOut = await signOut(instance, token)
  assert.equal(secondSignOut, false)
})

// Expiry is enforced independently of sign-out — a session past its
// `expiresAt` must resolve to `null` from `currentSession` even though
// nobody ever called `signOut` on it.
test('an expired session is treated as absent, not signed out', async (t) => {
  const testPostgres = await startTestPostgres('session-expiry')
  t.after(testPostgres.stop)
  await migrateIdentitySchema(testPostgres.pool)

  const instance = createIdentityInstance(testPostgres.pool)

  const { token } = await registerUser(instance, {
    email: `expiry-${Date.now()}@example.com`,
    password: 'correct horse battery staple',
  })

  // Backdate the session directly — simulates time passing without an
  // actual wait. Goes through the same internal adapter current-session.ts/
  // sign-out.ts use, not a raw query, since this package never gets a raw
  // client to query directly (see create-identity-instance.ts).
  const context = await instance.$context
  await context.internalAdapter.updateSession(token, { expiresAt: new Date(Date.now() - 1000) })

  const session = await currentSession(instance, { sessionToken: token })
  assert.equal(session, null)
})
