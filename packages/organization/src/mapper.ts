import type { InvitationRecord, MembershipRecord, OrganizationRecord } from './types'

export function toOrganizationRecord(row: any): OrganizationRecord {
  return { id: row.id, name: row.name, type: row.type, settings: row.settings as Record<string, unknown>, createdAt: row.createdAt }
}
export function toMembershipRecord(row: any): MembershipRecord {
  return { id: row.id, userId: row.userId, organizationId: row.organizationId, hierarchyNodeId: row.hierarchyNodeId, status: row.status, createdAt: row.createdAt }
}
export function toInvitationRecord(row: any): InvitationRecord {
  return { id: row.id, organizationId: row.organizationId, email: row.email, invitedByUserId: row.invitedByUserId, hierarchyNodeId: row.hierarchyNodeId, accessProfileIds: row.accessProfileIds, token: row.token, expiresAt: row.expiresAt, status: row.status, createdAt: row.createdAt }
}
