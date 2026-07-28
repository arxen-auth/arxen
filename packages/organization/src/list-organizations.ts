import type { OrganizationDatabase } from './database'
import { findOrCreatePersonalOrganization } from './find-or-create-personal-organization'
import { toOrganizationRecord } from './mapper'
import type { OrganizationPrincipal, OrganizationRecord } from './types'
export async function listOrganizations(db: OrganizationDatabase, principal: OrganizationPrincipal): Promise<OrganizationRecord[]> {
  const personal = await findOrCreatePersonalOrganization(db, principal.userId)
  const memberships = await db.membership.findMany({ where: { userId: principal.userId, status: 'ACTIVE', organization: { type: 'workspace' } }, include: { organization: true }, orderBy: { createdAt: 'asc' } })
  return [personal, ...memberships.map((membership) => toOrganizationRecord(membership.organization))]
}
