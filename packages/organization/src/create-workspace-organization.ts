import type { OrganizationDatabase } from './database'
import { toOrganizationRecord } from './mapper'
import type { CreateOrganizationInput, OrganizationRecord } from './types'
export async function createWorkspaceOrganization(db: OrganizationDatabase, input: CreateOrganizationInput): Promise<OrganizationRecord> {
  const organization = await db.organization.create({ data: { name: input.name, type: 'workspace', settings: input.settings ?? {} } })
  await db.membership.create({ data: { userId: input.userId, organizationId: organization.id, status: 'ACTIVE' } })
  return toOrganizationRecord(organization)
}
