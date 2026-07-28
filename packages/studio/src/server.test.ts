import assert from 'node:assert/strict'
import test from 'node:test'
import { startStudio } from './server'

test('manifest-driven panels omit uninstalled plugins', async () => {
  const studio = await startStudio({ plugins: [{ name: 'identity' }], database: { arxenPrismaClient: { user: { findMany: async () => [{ id: 'user-1' }] } } } }, { port: 4851 })
  try {
    assert.deepEqual(studio.panels, ['Users'])
    const panels = await fetch(`http://${studio.host}:${studio.port}/api/panels`).then(response => response.json())
    assert.deepEqual(panels, ['Users'])
    assert.equal((await fetch(`http://${studio.host}:${studio.port}/api/organizations`)).status, 404)
  } finally { await studio.close() }
})

test('port collision increments from requested port', async () => {
  const first = await startStudio({ plugins: [{ name: 'identity' }] }, { port: 4852 })
  const second = await startStudio({ plugins: [{ name: 'identity' }] }, { port: 4852 })
  try { assert.equal(second.port, 4853) } finally { await second.close(); await first.close() }
})
