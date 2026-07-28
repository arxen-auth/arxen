import type { AccessControlDatabase } from '../database'
import type { AccessProfileAssignmentRecord } from '../types'
import { toAccessProfileAssignmentRecord } from './mapper'
export async function listAssignmentsByPrincipal(db: AccessControlDatabase, userId: string, organizationId: string): Promise<AccessProfileAssignmentRecord[]> {
  return (await db.accessProfileAssignment.findMany({ where: { userId, organizationId }, orderBy: { assignedAt: 'asc' } })).map(toAccessProfileAssignmentRecord)
}
