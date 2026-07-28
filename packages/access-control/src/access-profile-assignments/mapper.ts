import type { AccessProfileAssignmentRecord } from '../types'
export function toAccessProfileAssignmentRecord(row: any): AccessProfileAssignmentRecord {
  return { id: row.id, accessProfileId: row.accessProfileId, userId: row.userId, organizationId: row.organizationId, scopeHierarchyNodeId: row.scopeHierarchyNodeId, assignedAt: row.assignedAt, assignedBy: row.assignedBy }
}
