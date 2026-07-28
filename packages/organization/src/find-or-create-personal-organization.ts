import type { OrganizationDatabase } from './database'
import { toOrganizationRecord } from './mapper'
import type { OrganizationRecord } from './types'

export async function findOrCreatePersonalOrganization(db: OrganizationDatabase, userId: string): Promise<OrganizationRecord> {
  const existing = await db.membership.findFirst({ where: { userId, status: 'ACTIVE', organization: { type: 'personal' } }, include: { organization: true } })
  if (existing) return toOrganizationRecord(existing.organization)
  const organization = await db.organization.create({ data: { name: 'Personal', type: 'personal', settings: {} } })
  await db.membership.create({ data: { userId, organizationId: organization.id, status: 'ACTIVE' } })
  return toOrganizationRecord(organization)
}
