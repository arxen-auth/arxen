import assert from 'node:assert/strict'
import { test } from 'node:test'
import { check } from './check'
import { checkBulk } from './check-bulk'
import { checkFilter } from './check-filter'
import { evaluateAccess } from './evaluate-access'

function database(): any {
  return {
    accessProfileAssignment: { findMany: async ({ where }: any) => where.organizationId === 'org_1' || where.organizationId === 'personal:user_1' ? [{ accessProfileId: 'profile_1' }] : [] },
    profileGrant: { findMany: async () => [{ accessProfileId: 'profile_1', resourceId: 'resource_1', actionIds: ['read_1', 'write_1'], resource: { name: 'invoice', deprecatedAt: null } }], count: async () => 0 },
    action: { findMany: async () => [{ id: 'read_1', name: 'read' }, { id: 'write_1', name: 'write' }] },
    resource: { upsert: async () => ({}), findFirst: async () => null, findMany: async () => [], update: async () => ({}) },
    policy: { findMany: async () => [] },
  }
}

test('six-step RBAC evaluation grants through the personal organization fallback', async () => {
  const db = database()
  assert.deepEqual(await evaluateAccess(db, { userId: 'user_1' }, 'read', 'invoice'), {
    allow: true, organizationId: 'personal:user_1', matchedAccessProfileId: 'profile_1',
  })
  assert.equal(await check(db, { userId: 'user_1' }, 'delete', 'invoice'), false)
  assert.deepEqual(await checkFilter(db, { userId: 'user_1' }, 'read', 'invoice', ['i_1', 'i_2']), ['i_1', 'i_2'])
})

test('the same evaluation works through the optional Organization Contract', async () => {
  const db = database()
  const options = { organizationContract: { currentOrganization: async () => ({ id: 'org_1' }) } }
  assert.equal(await check(db, { userId: 'user_1' }, 'write', 'invoice', options), true)
  assert.deepEqual(await checkBulk(db, { userId: 'user_1' }, [{ action: 'read', resource: 'invoice' }, { action: 'delete', resource: 'invoice' }], options), [
    { action: 'read', resource: 'invoice', allow: true }, { action: 'delete', resource: 'invoice', allow: false },
  ])
})
