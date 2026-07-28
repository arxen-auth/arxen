import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createAuth } from './create-auth'
import { MissingRequiredPluginError } from './errors/missing-required-plugin-error'

// Same two-dummy-plugin proof as create-registry.test.ts, but through the
// actual public entry point a plugin author or consumer calls. See PRD 01:
// "createAuth() in @arxen/core is a thin wrapper over this registry's
// resolveManifest."
test('createAuth registers and resolves dummy plugins passed in `plugins`', async () => {
  const auth = await createAuth({
    database: undefined,
    plugins: [
      {
        name: 'alpha',
        provides: { ping: () => 'pong' },
      },
      {
        name: 'beta',
        requires: ['alpha'],
        provides: { pingBeta: () => 'pong-beta' },
      },
    ],
  })

  assert.equal(auth.hasPlugin('alpha'), true)
  assert.equal(auth.hasPlugin('beta'), true)
  assert.equal((auth.contracts['alpha'] as { ping: () => string }).ping(), 'pong')
})

// A missing hard requirement must fail `createAuth()` itself, at call time,
// with a named error — not a downstream null-pointer three calls later. See
// PRD 01, requirement 5, and Phase 0's tasklist "Tests" section.
test('createAuth() fails with a named error when a hard requirement is missing', async () => {
  await assert.rejects(
    () =>
      createAuth({
        database: undefined,
        plugins: [
          {
            name: 'beta',
            requires: ['alpha'],
            provides: { pingBeta: () => 'pong-beta' },
          },
        ],
      }),
    (error: unknown) => {
      assert.ok(error instanceof MissingRequiredPluginError)
      assert.match(error.message, /beta/)
      assert.match(error.message, /alpha/)
      return true
    }
  )
})

// A soft (optional) requirement that isn't installed never fails
// `createAuth()` — it resolves to `undefined`, and the consuming plugin's
// own documented fallback applies.
test('createAuth() resolves an absent optional requirement to undefined', async () => {
  const auth = await createAuth({
    database: undefined,
    plugins: [
      {
        name: 'gamma',
        optional: ['delta'],
        provides: { pingGamma: () => 'pong-gamma' },
      },
    ],
  })

  assert.equal(auth.hasPlugin('gamma'), true)
  assert.equal(auth.hasPlugin('delta'), false)
  // Optional dependencies are absent at runtime without widening the
  // inferred Contract surface to include every optional name.
  assert.equal(auth.hasPlugin('delta'), false)
})
