import assert from 'node:assert/strict'
import test from 'node:test'
import { createPrismaClient } from './prisma-client'
import { auth as authPromise } from './auth'

const prisma = createPrismaClient()
const auth = await authPromise

test('example project: hierarchy keeps Access Control unchanged and revokes out-of-scope assignments', async () => {
  const suffix = `hierarchy_${Date.now().toString(36)}`
  const userId = `member_${suffix}`
  await prisma.user.create({ data: { id: userId, email: `${userId}@example.test`, name: 'Hierarchy member' } })
  const organization = await auth.organization.create({ userId, name: suffix })
  const root = await auth.organization.hierarchy.createNode({ userId, organizationId: organization.id, name: 'Root', type: 'workspace' })
  const west = await auth.organization.hierarchy.createNode({ userId, organizationId: organization.id, parentNodeId: root.id, name: 'West', type: 'branch' })
  const teamA = await auth.organization.hierarchy.createNode({ userId, organizationId: organization.id, parentNodeId: west.id, name: 'Team A', type: 'team' })
  const east = await auth.organization.hierarchy.createNode({ userId, organizationId: organization.id, parentNodeId: root.id, name: 'East', type: 'branch' })
  const resource = await auth.accessControl.resources.register({ name: `report_${suffix}` })
  const action = await auth.accessControl.resources.registerAction({ resourceId: resource.id, name: 'read' })
  const profile = await auth.accessControl.profiles.create({ organizationId: organization.id, name: `west-reader_${suffix}` })
  await auth.accessControl.profiles.updateGrants(profile.id, [{ resourceId: resource.id, actionIds: [action.id] }])
  await auth.accessControl.assignments.assign({ accessProfileId: profile.id, userId, organizationId: organization.id, scopeHierarchyNodeId: west.id })

  await auth.organization.hierarchy.setMembershipNode({ userId, organizationId: organization.id, hierarchyNodeId: teamA.id })
  const selected = await auth.organization.switch({ userId, organizationId: organization.id })
  assert.deepEqual(selected.hierarchyPath?.map((node) => node.id), [root.id, west.id, teamA.id])
  assert.equal(await auth.accessControl.check({ userId }, 'read', resource.name, { organizationId: organization.id }), true)

  await auth.organization.hierarchy.setMembershipNode({ userId, organizationId: organization.id, hierarchyNodeId: east.id })
  assert.equal((await auth.accessControl.assignments.listByPrincipal(userId, organization.id)).some((assignment) => assignment.accessProfileId === profile.id), false)
  assert.equal(await auth.accessControl.check({ userId }, 'read', resource.name, { organizationId: organization.id }), false)

  await assert.rejects(() => auth.organization.hierarchy.moveNode({ userId, nodeId: root.id, parentNodeId: teamA.id }), /Invalid hierarchy move/)
  await assert.rejects(() => auth.organization.hierarchy.deleteNode({ userId, nodeId: root.id }), /not empty/)
  await prisma.user.delete({ where: { id: userId } })
})

test.after(async () => prisma.$disconnect())
