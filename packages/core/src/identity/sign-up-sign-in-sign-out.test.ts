import { test } from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import { createAuth } from '../create-auth'
import { startTestPostgres } from './test-support/start-test-postgres'
import { migrateIdentitySchema } from './test-support/migrate-identity-schema'

// Phase 1 tasklist / PRD 02 success criteria: "A throwaway Express app
// signs up, signs in, and signs out a real user against a local Postgres,
// using only createAuth() and auth.handler — no plugins beyond Identity
// installed." Every call in this test goes through HTTP, against Better
// Auth's own mounted routes — no direct function calls into this package's
// internals (contrast sign-out.test.ts, which exercises the programmatic
// surface instead).
test('a throwaway Express app completes sign-up -> sign-in -> sign-out using only createAuth() + auth.handler', async (t) => {
  const testPostgres = await startTestPostgres('signup-signin-signout')
  t.after(testPostgres.stop)

  await migrateIdentitySchema(testPostgres.pool)

  const auth = await createAuth({ database: testPostgres.pool, plugins: [] })

  const app = express()
  // Express 5's wildcard syntax (path-to-regexp v8) requires a named
  // parameter — `/*splat`, not the bare `*` Express 4 accepted. Mounted at
  // the root, not `/api/auth`, and forwarding the request as-is: Better
  // Auth's own router matches against the full incoming URL (including its
  // configured `basePath`, default `/api/auth`), so nothing here strips or
  // rewrites the path before handing it to `auth.handler`.
  app.all('/*splat', (req, res) => auth.handler(req, res))

  const server = app.listen(0)
  await new Promise<void>((resolve) => server.once('listening', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') {
    throw new Error('expected the throwaway Express server to bind a TCP address')
  }
  const baseUrl = `http://127.0.0.1:${address.port}`

  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())))

  const email = `signup-${Date.now()}@example.com`
  const password = 'correct horse battery staple'

  // Sign up.
  const signUpResponse = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password, name: 'Test User' }),
  })
  // `assert.equal`'s message argument is evaluated eagerly regardless of
  // whether the assertion passes — reading the body into a variable first,
  // rather than inline in the assertion call, is what keeps a passing
  // assertion from consuming the response body the next line still needs.
  const signUpResponseBody = await signUpResponse.text()
  assert.equal(signUpResponse.ok, true, `sign-up failed: ${signUpResponseBody}`)
  const signUpBody = JSON.parse(signUpResponseBody) as { token: string; user: { id: string; email: string } }
  assert.ok(signUpBody.token, 'sign-up should return a session token')
  assert.equal(signUpBody.user.email, email)
  const signUpCookie = signUpResponse.headers.get('set-cookie')
  assert.ok(signUpCookie, 'sign-up should set a session cookie for the sign-out request below')

  // The session sign-up created is visible through createAuth()'s own
  // Identity Contract, not just Better Auth's raw HTTP response — proves
  // `auth.handler` and `auth.contracts.identity` are reading/writing the
  // same underlying instance.
  const principalAfterSignUp = await auth.contracts.identity?.currentPrincipal({
    sessionToken: signUpBody.token,
  })
  assert.equal(principalAfterSignUp?.id, signUpBody.user.id)

  // Sign out.
  const signOutResponse = await fetch(`${baseUrl}/api/auth/sign-out`, {
    method: 'POST',
    headers: { cookie: signUpCookie ?? '' },
  })
  const signOutResponseBody = await signOutResponse.text()
  assert.equal(signOutResponse.ok, true, `sign-out failed: ${signOutResponseBody}`)

  const sessionAfterSignOut = await auth.contracts.identity?.currentSession({
    sessionToken: signUpBody.token,
  })
  assert.equal(sessionAfterSignOut, null)

  // Sign in again, with the same credentials, proving the account
  // sign-up created is durable past that first sign-out.
  const signInResponse = await fetch(`${baseUrl}/api/auth/sign-in/email`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const signInResponseBody = await signInResponse.text()
  assert.equal(signInResponse.ok, true, `sign-in failed: ${signInResponseBody}`)
  const signInBody = JSON.parse(signInResponseBody) as { token: string; user: { id: string; email: string } }
  assert.ok(signInBody.token)
  assert.equal(signInBody.user.id, signUpBody.user.id)

  const sessionAfterSignIn = await auth.contracts.identity?.currentSession({
    sessionToken: signInBody.token,
  })
  assert.ok(sessionAfterSignIn, 'the new sign-in session should resolve')
})
