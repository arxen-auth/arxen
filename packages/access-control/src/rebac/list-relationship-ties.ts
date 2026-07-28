import type { AccessControlDatabase } from '../database'
import type { RelationshipTieRecord } from '../types'
export type ListRelationshipTiesOptions = Partial<Pick<RelationshipTieRecord, 'subjectUserId' | 'relation' | 'resourceInstanceId'>>
export async function listRelationshipTies(db: AccessControlDatabase, options: ListRelationshipTiesOptions = {}): Promise<RelationshipTieRecord[]> {
  return (await db.relationshipTie.findMany({ where: options, orderBy: { createdAt: 'desc' } })).map((row) => ({ id: row.id, subjectUserId: row.subjectUserId, relation: row.relation, resourceInstanceId: row.resourceInstanceId, createdAt: row.createdAt }))
}
