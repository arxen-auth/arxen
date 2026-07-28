import assert from 'node:assert/strict'
import test from 'node:test'
import { SchemaCollisionError, mergeSchema } from './schema'

const baseSchema = 'generator client { provider = "prisma-client-js" }\n\ndatasource db { provider = "postgresql" }\n'
const identity = 'model User {\n  id String @id\n}\n'
const organization = 'model Organization {\n  id String @id\n}\n'

test('schema generation is idempotent', () => {
  const generated = mergeSchema(baseSchema, [identity])
  assert.equal(mergeSchema(generated, [identity]), generated)
})

test('schema generation adds a newly installed plugin without changing existing plugin models', () => {
  const identityOnly = mergeSchema(baseSchema, [identity])
  const withOrganization = mergeSchema(identityOnly, [identity, organization])
  assert.match(withOrganization, /model User/)
  assert.match(withOrganization, /model Organization/)
})

test('consumer model collisions fail loudly', () => {
  assert.throws(() => mergeSchema(baseSchema + '\nmodel User { id String @id }\n', [identity]), SchemaCollisionError)
})

