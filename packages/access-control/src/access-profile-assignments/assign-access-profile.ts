import type { AccessControlDatabase } from '../database'
import { AccessProfileNotFoundError } from '../errors'
import type { AccessProfileAssignmentRecord } from '../types'
import { toAccessProfileAssignmentRecord } from './mapper'
import { invalidateGrants } from '../cache/grants-cache'
export type AssignAccessProfileInput = { accessProfileId: string; userId: string; organizationId: string; scopeHierarchyNodeId?: string; assignedBy?: string }
export async function assignAccessProfile(db: AccessControlDatabase, input: AssignAccessProfileInput): Promise<AccessProfileAssignmentRecord> {
  if (!(await db.accessProfile.findFirst({ where: { id: input.accessProfileId } }))) throw new AccessProfileNotFoundError(input.accessProfileId)
  const result = toAccessProfileAssignmentRecord(await db.accessProfileAssignment.upsert({
    where: { accessProfileId_userId_organizationId: { accessProfileId: input.accessProfileId, userId: input.userId, organizationId: input.organizationId } },
    create: { ...input },
    update: { scopeHierarchyNodeId: input.scopeHierarchyNodeId, assignedBy: input.assignedBy },
  }))
  invalidateGrants(input.organizationId, input.userId)
  return result
}
