import assert from 'node:assert/strict'
import test from 'node:test'
import { createPrismaClient } from './prisma-client'
import { auth as authPromise } from './auth'

const prisma = createPrismaClient()
const auth = await authPromise

test('example project: SSO provisioning is idempotent and SCIM sync applies hierarchy and profile mappings', async () => {
  const suffix = `enterprise_${Date.now().toString(36)}`
  const user = await prisma.user.create({ data: { id: `user_${suffix}`, email: `${suffix}@example.test`, name: 'Enterprise user' } })
  const owner = await prisma.user.create({ data: { id: `owner_${suffix}`, email: `owner-${suffix}@example.test`, name: 'Owner' } })
  const organization = await auth.organization.create({ userId: owner.id, name: suffix })
  const node = await auth.organization.hierarchy.createNode({ userId: owner.id, organizationId: organization.id, name: 'Enterprise', type: 'department' })
  const profile = await auth.accessControl.profiles.create({ organizationId: organization.id, name: `employee_${suffix}` })
  await auth.sso.providers.register({ providerId: `provider_${suffix}`, issuer: 'https://issuer.example.test', domain: 'example.test', oidcConfig: { clientId: 'client' }, registeredByUserId: owner.id, defaultOrganizationId: organization.id, defaultAccessProfileId: profile.id })

  const { provisionSsoUser } = await import('@arxen/sso')
  await Promise.all([provisionSsoUser((auth.database as any).arxenPrismaClient, { user: { id: user.id }, provider: { providerId: `provider_${suffix}` } }), provisionSsoUser((auth.database as any).arxenPrismaClient, { user: { id: user.id }, provider: { providerId: `provider_${suffix}` } })])
  assert.equal(await prisma.membership.count({ where: { userId: user.id, organizationId: organization.id } }), 1)
  assert.equal(await prisma.accessProfileAssignment.count({ where: { userId: user.id, accessProfileId: profile.id } }), 1)

  await auth.scim.groups.setMapping({ groupDisplayName: `Engineering ${suffix}`, targetHierarchyNodeId: node.id, targetAccessProfileId: profile.id })
  await auth.scim.groups.sync({ externalId: 'engineering', displayName: `Engineering ${suffix}`, memberUserIds: [user.id] })
  assert.equal((await prisma.membership.findUnique({ where: { userId_organizationId: { userId: user.id, organizationId: organization.id } } }))?.hierarchyNodeId, node.id)
  assert.equal(await prisma.accessProfileAssignment.count({ where: { userId: user.id, accessProfileId: profile.id } }), 1)
  await prisma.user.deleteMany({ where: { id: { in: [user.id, owner.id] } } })
})

test.after(async () => prisma.$disconnect())
