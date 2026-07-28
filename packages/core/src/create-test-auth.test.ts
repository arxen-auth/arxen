import assert from 'node:assert/strict'
import test from 'node:test'
import { createTestAuth } from './create-test-auth'

test('createTestAuth fails closed until a permission is granted', async () => {
  const auth = createTestAuth()
  auth.setUser({ id: 'user_1' })
  const input = { method: 'POST', body: JSON.stringify({ action: 'read', resource: 'document' }) }
  assert.deepEqual(await (await auth.fetch('/check', input)).json(), { allowed: false })
  auth.grant({ userId: 'user_1', action: 'read', resource: 'document' })
  assert.deepEqual(await (await auth.fetch('/check', input)).json(), { allowed: true })
})
