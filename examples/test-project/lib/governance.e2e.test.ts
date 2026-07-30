import assert from 'node:assert/strict'
import test from 'node:test'
import { createPrismaClient } from './prisma-client'
import { prismaAdapter } from '@arxen/adapter-prisma'
import { createAuth } from '@arxen/core'
import { organization } from '@arxen/organization'
import { accessControl } from '@arxen/access-control'
import { governance } from '@arxen/governance'

const prisma = createPrismaClient()
const makeAuth = () => createAuth({ database: prismaAdapter(prisma), plugins: [organization({ workspaces: true, hierarchy: true }), accessControl(), governance()] })

test('example project: governance audits Identity, Organization, Hierarchy, and Access Control mutations', async () => {
  const auth = await makeAuth()
  const suffix = Date.now().toString(36)
  const identity = await auth.identity.register({ email: `audit-${suffix}@example.test`, password: 'A-secure-test-password-123', name: 'Audit user' })
  const userId = identity.user.id
  const workspace = await auth.organization.create({ userId, name: `Audit ${suffix}` })
  const node = await auth.organization.hierarchy.createNode({ userId, organizationId: workspace.id, name: 'Root', type: 'root' })
  const resource = await auth.accessControl.resources.register({ name: `audit_resource_${suffix}` })
  const actions = (await auth.governance.auditLog.list()).map((entry: any) => entry.action)
  assert.ok(actions.includes('identity.user.registered'))
  assert.ok(actions.includes('organization.created'))
  assert.ok(actions.includes('hierarchy.node.created'))
  assert.ok(actions.includes('schema.resource.registered'))
  const organizationEntry = (await auth.governance.auditLog.list()).find((entry: any) => entry.action === 'organization.created')
  assert.equal(organizationEntry?.actorId, userId)
  assert.equal(resource.name, `audit_resource_${suffix}`)
  await prisma.user.delete({ where: { id: userId } })
})

test('example project: feature flags persist across fresh createAuth calls', async () => {
  const key = `new-dashboard-${Date.now().toString(36)}`
  const first = await makeAuth()
  await first.governance.flags.set(key, true)
  assert.equal(await first.governance.flags.isEnabled(key), true)
  const second = await makeAuth()
  assert.equal(await second.governance.flags.isEnabled(key), true)
})

test.after(async () => prisma.$disconnect())
