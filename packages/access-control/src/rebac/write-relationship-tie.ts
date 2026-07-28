import type { AccessControlDatabase } from '../database'
import type { RelationshipTieRecord } from '../types'
export type WriteRelationshipTieInput = { subjectUserId: string; relation: string; resourceInstanceId: string }
export async function writeRelationshipTie(db: AccessControlDatabase, input: WriteRelationshipTieInput): Promise<RelationshipTieRecord> {
  const row = await db.relationshipTie.upsert({ where: { subjectUserId_relation_resourceInstanceId: input }, create: input, update: {} })
  return { id: row.id, subjectUserId: row.subjectUserId, relation: row.relation, resourceInstanceId: row.resourceInstanceId, createdAt: row.createdAt }
}
