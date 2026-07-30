import assert from 'node:assert/strict'
import test from 'node:test'
import { createPrismaClient } from './prisma-client'
import { createServer } from 'node:http'
import { auth as authPromise } from './auth'

const prisma = createPrismaClient()
const auth = await authPromise

test('example project: Access Control checks and cache invalidation work end to end', async () => {
  const suffix = Date.now().toString(36)
  const userId = `rbac_${suffix}`
  await prisma.user.create({ data: { id: userId, email: `${userId}@example.test`, name: 'RBAC user' } })
  const organization = await auth.organization.create({ userId, name: `RBAC ${suffix}` })
  const resource = await auth.accessControl.resources.register({ name: `invoice_${suffix}` })
  const action = await auth.accessControl.resources.registerAction({ resourceId: resource.id, name: 'read' })
  const profile = await auth.accessControl.profiles.create({ organizationId: organization.id, name: `reader_${suffix}` })
  await auth.accessControl.profiles.updateGrants(profile.id, [{ resourceId: resource.id, actionIds: [action.id] }])
  await auth.accessControl.assignments.assign({ accessProfileId: profile.id, userId, organizationId: organization.id })

  assert.equal(await auth.accessControl.check({ userId }, 'read', resource.name, { organizationId: organization.id }), true)
  await auth.accessControl.profiles.updateGrants(profile.id, [])
  assert.equal(await auth.accessControl.check({ userId }, 'read', resource.name, { organizationId: organization.id }), false)
  await prisma.user.delete({ where: { id: userId } })
})

test('example project: one profile mixes unconditional RBAC, ABAC, and ReBAC grants', async (t) => {
  const suffix = `${Date.now().toString(36)}_mixed`
  const userId = `mixed_${suffix}`
  const server = createServer((request, response) => {
    let body = ''
    request.on('data', (chunk) => { body += chunk })
    request.on('end', () => {
      const resourceId = JSON.parse(body).resourceId
      response.setHeader('content-type', 'application/json')
      response.end(JSON.stringify({ attributes: { ownerId: resourceId === 'invoice_owned' ? userId : 'other' } }))
    })
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Attribute server failed to bind')
  await prisma.user.create({ data: { id: userId, email: `${userId}@example.test`, name: 'Mixed user' } })
  const organization = await auth.organization.create({ userId, name: `Mixed ${suffix}` })
  const rbac = await auth.accessControl.resources.register({ name: `document_${suffix}` })
  const abac = await auth.accessControl.resources.register({ name: `invoice_${suffix}`, attributeLookupUrl: `http://127.0.0.1:${address.port}`, attributeLookupSecret: 'test-secret' })
  const rebac = await auth.accessControl.resources.register({ name: `lead_${suffix}` })
  const [read, view, update] = await Promise.all([
    auth.accessControl.resources.registerAction({ resourceId: rbac.id, name: 'read' }),
    auth.accessControl.resources.registerAction({ resourceId: abac.id, name: 'view' }),
    auth.accessControl.resources.registerAction({ resourceId: rebac.id, name: 'update' }),
  ])
  const profile = await auth.accessControl.profiles.create({ organizationId: organization.id, name: `mixed_${suffix}` })
  await auth.accessControl.profiles.updateGrants(profile.id, [
    { resourceId: rbac.id, actionIds: [read.id] }, { resourceId: abac.id, actionIds: [view.id] }, { resourceId: rebac.id, actionIds: [update.id] },
  ])
  await auth.accessControl.assignments.assign({ accessProfileId: profile.id, userId, organizationId: organization.id })
  await auth.accessControl.conditionSets.create({ accessProfileId: profile.id, resourceId: abac.id, actionId: view.id, name: `owner_${suffix}`, conditions: [{ type: 'comparison', field: 'ownerId', operator: 'eq', valueRef: 'principal.userId' }] })
  await auth.accessControl.conditionSets.create({ accessProfileId: profile.id, resourceId: rebac.id, actionId: update.id, name: `owner_tie_${suffix}`, conditions: [{ type: 'relation', relation: 'owner' }] })
  await auth.accessControl.relationshipTies.write({ subjectUserId: userId, relation: 'owner', resourceInstanceId: 'lead_owned' })
  const options = { organizationId: organization.id }
  assert.equal(await auth.accessControl.check({ userId }, 'read', rbac.name, options), true)
  assert.equal(await auth.accessControl.check({ userId }, 'view', abac.name, { ...options, resourceId: 'invoice_owned' }), true)
  assert.equal(await auth.accessControl.check({ userId }, 'view', abac.name, { ...options, resourceId: 'invoice_other' }), false)
  assert.equal(await auth.accessControl.check({ userId }, 'update', rebac.name, { ...options, resourceId: 'lead_owned' }), true)
  assert.equal(await auth.accessControl.check({ userId }, 'update', rebac.name, { ...options, resourceId: 'lead_other' }), false)
  await prisma.user.delete({ where: { id: userId } })
})

test.after(async () => prisma.$disconnect())
