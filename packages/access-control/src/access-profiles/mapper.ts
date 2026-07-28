import type { AccessProfileRecord, ProfileGrantRecord } from '../types'

export function toAccessProfileRecord(row: any): AccessProfileRecord {
  return { id: row.id, organizationId: row.organizationId, name: row.name, description: row.description, isSystemDefined: row.isSystemDefined, createdBy: row.createdBy, createdAt: row.createdAt }
}
export function toProfileGrantRecord(row: any): ProfileGrantRecord {
  return { id: row.id, accessProfileId: row.accessProfileId, resourceId: row.resourceId, actionIds: row.actionIds }
}
