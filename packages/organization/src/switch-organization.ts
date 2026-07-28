import type { OrganizationDatabase } from './database'
import { MembershipNotFoundError } from './errors'
import { toOrganizationRecord } from './mapper'
import { getHierarchyNodePath } from './hierarchy'
import type { OrganizationPrincipal, OrganizationWithHierarchyPath } from './types'
export async function switchOrganization(db: OrganizationDatabase, principal: OrganizationPrincipal, organizationId: string): Promise<OrganizationWithHierarchyPath> {
  const membership = await db.membership.findFirst({ where: { userId: principal.userId, organizationId, status: 'ACTIVE' }, include: { organization: true } })
  if (!membership) throw new MembershipNotFoundError(`user ${principal.userId} has no active membership in organization ${organizationId}`)
  const hierarchyPath = membership.hierarchyNodeId ? await getHierarchyNodePath(db, membership.hierarchyNodeId) : undefined
  return { ...toOrganizationRecord(membership.organization), ...(hierarchyPath?.length ? { hierarchyPath } : {}) }
}
