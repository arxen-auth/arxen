import type { ScimDatabase } from './database'
import type { ScimGroupInput, ScimGroupMappingInput, ScimGroupMappingRecord, ScimUserInput, ScimUserRecord } from './types'
const user = (row: any): ScimUserRecord => ({ id: row.id, externalId: null, userName: row.email, email: row.email, name: row.name, active: row.status === 'ACTIVE' })
const mapping = (row: any): ScimGroupMappingRecord => ({ id: row.id, groupDisplayName: row.groupDisplayName, targetHierarchyNodeId: row.targetHierarchyNodeId, targetAccessProfileId: row.targetAccessProfileId })
export async function listScimUsers(db: ScimDatabase, filterEmail?: string) { return (await db.user.findMany({ where: filterEmail ? { email: filterEmail } : {} })).map(user) }
export async function getScimUser(db: ScimDatabase, id: string) { const row = await db.user.findUnique({ where: { id } }); if (!row) throw new ScimUserNotFoundError(id); return user(row) }
export async function upsertScimUser(db: ScimDatabase, input: ScimUserInput) { const existing = await db.user.findFirst({ where: { email: input.email } }); return user(existing ? await db.user.update({ where: { id: existing.id }, data: { name: input.name, status: input.active ? 'ACTIVE' : 'SUSPENDED' } }) : await db.user.create({ data: { email: input.email, name: input.name, status: input.active ? 'ACTIVE' : 'SUSPENDED' } })) }
export async function deactivateScimUser(db: ScimDatabase, id: string) { await db.user.update({ where: { id }, data: { status: 'SUSPENDED' } }) }
export async function listScimGroupMappings(db: ScimDatabase) { return (await db.scimGroupMapping.findMany({ orderBy: { groupDisplayName: 'asc' } })).map(mapping) }
export async function setScimGroupMapping(db: ScimDatabase, input: ScimGroupMappingInput) { return mapping(await db.scimGroupMapping.upsert({ where: { groupDisplayName: input.groupDisplayName }, create: input, update: { targetHierarchyNodeId: input.targetHierarchyNodeId, targetAccessProfileId: input.targetAccessProfileId } })) }
export async function syncScimGroup(db: ScimDatabase, input: ScimGroupInput) {
  const target = await db.scimGroupMapping.findUnique({ where: { groupDisplayName: input.displayName } }); if (!target || (!target.targetHierarchyNodeId && !target.targetAccessProfileId)) return
  const node = target.targetHierarchyNodeId ? await db.hierarchyNode.findUnique({ where: { id: target.targetHierarchyNodeId } }) : null
  if (target.targetHierarchyNodeId && !node) throw new ScimGroupMappingInvalidError(`target hierarchy node ${target.targetHierarchyNodeId} no longer exists`)
  const profile = target.targetAccessProfileId ? await db.accessProfile.findFirst({ where: { id: target.targetAccessProfileId } }) : null
  if (target.targetAccessProfileId && !profile?.organizationId) throw new ScimGroupMappingInvalidError(`target access profile ${target.targetAccessProfileId} must be organization-scoped`)
  for (const userId of input.memberUserIds) {
    if (node) await db.membership.upsert({ where: { userId_organizationId: { userId, organizationId: node.organizationId } }, create: { userId, organizationId: node.organizationId, hierarchyNodeId: node.id, status: 'ACTIVE' }, update: { hierarchyNodeId: node.id, status: 'ACTIVE' } })
    if (profile) { await db.membership.upsert({ where: { userId_organizationId: { userId, organizationId: profile.organizationId } }, create: { userId, organizationId: profile.organizationId, status: 'ACTIVE' }, update: { status: 'ACTIVE' } }); await db.accessProfileAssignment.upsert({ where: { accessProfileId_userId_organizationId: { accessProfileId: profile.id, userId, organizationId: profile.organizationId } }, create: { accessProfileId: profile.id, userId, organizationId: profile.organizationId }, update: {} }) }
  }
}
export class ScimUserNotFoundError extends Error { constructor(id: string) { super(`SCIM user not found: ${id}`); this.name = 'ScimUserNotFoundError' } }
export class ScimGroupMappingInvalidError extends Error { constructor(detail: string) { super(`SCIM group mapping invalid: ${detail}`); this.name = 'ScimGroupMappingInvalidError' } }
