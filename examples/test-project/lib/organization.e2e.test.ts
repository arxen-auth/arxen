import assert from 'node:assert/strict'
import test from 'node:test'
import { createPrismaClient } from './prisma-client'
import { prismaAdapter } from '@arxen/adapter-prisma'
import { createAuth } from '@arxen/core'
import { organization } from '@arxen/organization'

const prisma = createPrismaClient()
const auth = await createAuth({ database: prismaAdapter(prisma), plugins: [organization({ workspaces: true })] })
const personalOnlyAuth = await createAuth({ database: prismaAdapter(prisma), plugins: [organization()] })

test('example project: personal-only configuration creates an organization lazily', async () => {
  const userId = `personal_${Date.now().toString(36)}`
  await prisma.user.create({ data: { id: userId, email: `${userId}@example.test`, name: 'Personal user' } })
  const organizations = await personalOnlyAuth.organization.list({ userId })
  assert.deepEqual(organizations.map((item) => item.type), ['personal'])
  assert.throws(() => personalOnlyAuth.organization.create({ userId, name: 'Not allowed' }), /disabled/)
  await prisma.user.delete({ where: { id: userId } })
})

test('example project: personal organization and workspace invite flow', async () => {
  const suffix = Date.now().toString(36)
  const ownerId = `owner_${suffix}`
  const memberId = `member_${suffix}`
  await prisma.user.createMany({ data: [
    { id: ownerId, email: `owner-${suffix}@example.test`, name: 'Owner' },
    { id: memberId, email: `member-${suffix}@example.test`, name: 'Member' },
  ] })

  const personal = await auth.organization.list({ userId: ownerId })
  assert.equal(personal.length, 1)
  assert.equal(personal[0]?.type, 'personal')

  const workspace = await auth.organization.create({ userId: ownerId, name: 'Acme' })
  const invitation = await auth.organization.invite({ userId: ownerId, organizationId: workspace.id, email: `member-${suffix}@example.test` })
  const membership = await auth.organization.accept({ userId: memberId, invitationId: invitation.id })
  const selected = await auth.organization.switch({ userId: memberId, organizationId: workspace.id })

  assert.equal(membership.status, 'ACTIVE')
  assert.equal(selected.id, workspace.id)
  assert.deepEqual((await auth.organization.list({ userId: memberId })).map((item) => item.type), ['personal', 'workspace'])

  await prisma.user.deleteMany({ where: { id: { in: [ownerId, memberId] } } })
})

test.after(async () => prisma.$disconnect())
