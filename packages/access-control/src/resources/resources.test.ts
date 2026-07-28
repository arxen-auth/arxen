import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SchemaEntityInUseError } from '../errors'
import { deprecateResource } from './deprecate-resource'
import { listResources } from './list-resources'
import { registerResource } from './register-resource'

function database(): any {
  const rows: any[] = []
  const grantCounts = new Map<string, number>()
  return {
    accessProfileAssignment: { findMany: async () => [] },
    action: { findMany: async () => [] },
    profileGrant: {
      findMany: async () => [],
      count: async ({ where }: any) => grantCounts.get(where.resourceId) ?? 0,
    },
    resource: {
      upsert: async ({ where, create, update }: any) => {
        const existing = rows.find((row) => row.name === where.name)
        if (existing) return Object.assign(existing, update)
        const row = { id: `resource_${rows.length + 1}`, name: create.name, description: create.description ?? null, deprecatedAt: null, createdAt: new Date() }
        rows.push(row)
        return row
      },
      findFirst: async ({ where }: any) => rows.find((row) => row.id === where.id) ?? null,
      findMany: async ({ where }: any) => rows.filter((row) => where.deprecatedAt === undefined || row.deprecatedAt === where.deprecatedAt).sort((a, b) => a.name.localeCompare(b.name)),
      update: async ({ where, data }: any) => Object.assign(rows.find((row) => row.id === where.id), data),
    },
    grantCounts,
  }
}

test('resource registration is additive, idempotent, and listable', async () => {
  const db = database()
  const invoice = await registerResource(db, { name: 'invoice', description: 'Invoices' })
  await deprecateResource(db, invoice.id)
  const restored = await registerResource(db, { name: 'invoice', description: 'Updated invoices' })
  assert.equal(restored.id, invoice.id)
  assert.equal(restored.deprecatedAt, null)
  assert.deepEqual((await listResources(db)).map((resource) => resource.name), ['invoice'])
})

test('in-use resource deprecation requires force and preserves the grant', async () => {
  const db = database()
  const resource = await registerResource(db, { name: 'invoice' })
  db.grantCounts.set(resource.id, 1)
  await assert.rejects(() => deprecateResource(db, resource.id), SchemaEntityInUseError)
  assert.equal((await listResources(db)).length, 1)
  await deprecateResource(db, resource.id, { force: true })
  assert.deepEqual(await listResources(db), [])
  assert.equal(await listResources(db, { includeDeprecated: true }).then((resources) => resources.length), 1)
})
