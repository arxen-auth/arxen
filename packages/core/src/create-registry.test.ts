import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRegistry } from './create-registry'
import { MissingRequiredPluginError } from './errors/missing-required-plugin-error'

// Two dummy plugins, one requiring the other's Contract — proves
// registration + dependency-ordered resolution end to end, with no domain
// logic (no Identity, no adapter) involved. Ported from Rykira's
// `packages/kernel/src/create-kernel.test.ts`. See PRD 01 success criteria.
test('two dummy plugins register and resolve correctly, dependency ordered', async () => {
  const registry = createRegistry()
  const initOrder: string[] = []

  registry.registerPlugin({
    name: 'alpha',
    provides: { ping: () => 'pong' },
    init: () => {
      initOrder.push('alpha')
    },
  })

  registry.registerPlugin({
    name: 'beta',
    requires: ['alpha'],
    provides: { pingBeta: () => 'pong-beta' },
    init: (ctx) => {
      // Proves beta's init actually receives alpha's already-resolved
      // Contract, not just a type — the dependency is live, not nominal.
      const alpha = ctx.contracts['alpha'] as { ping: () => string }
      assert.equal(alpha.ping(), 'pong')
      initOrder.push('beta')
    },
  })

  const manifest = await registry.resolveManifest(['alpha', 'beta'])

  assert.equal(manifest.hasPlugin('alpha'), true)
  assert.equal(manifest.hasPlugin('beta'), true)
  assert.deepEqual(initOrder, ['alpha', 'beta'])
  assert.equal((manifest.contracts['alpha'] as { ping: () => string }).ping(), 'pong')
  assert.equal((manifest.contracts['beta'] as { pingBeta: () => string }).pingBeta(), 'pong-beta')
})

// A hard requirement that isn't satisfied must fail Manifest resolution with
// a clear, named error — not a downstream null-pointer. See PRD 01,
// requirement 5, and success criteria.
test('resolveManifest throws a named error when a hard requirement is missing', async () => {
  const registry = createRegistry()

  registry.registerPlugin({
    name: 'beta',
    requires: ['alpha'],
    provides: { pingBeta: () => 'pong-beta' },
  })

  await assert.rejects(
    () => registry.resolveManifest(['beta']),
    (error: unknown) => {
      assert.ok(error instanceof MissingRequiredPluginError)
      assert.match(error.message, /beta/)
      assert.match(error.message, /alpha/)
      return true
    }
  )
})

// A soft (optional) requirement that isn't satisfied never fails anything —
// it resolves to `undefined` on the consuming plugin's `contracts`
// reference, and the consuming plugin's own code owns the fallback.
test('an absent optional requirement resolves to undefined, not a stub object', async () => {
  const registry = createRegistry()

  registry.registerPlugin({
    name: 'gamma',
    optional: ['delta'],
    provides: { pingGamma: () => 'pong-gamma' },
  })

  const manifest = await registry.resolveManifest(['gamma'])

  assert.equal(manifest.hasPlugin('gamma'), true)
  assert.equal(manifest.hasPlugin('delta'), false)
  assert.equal(manifest.contracts['delta'], undefined)
  assert.equal('delta' in manifest.contracts, false)
})
