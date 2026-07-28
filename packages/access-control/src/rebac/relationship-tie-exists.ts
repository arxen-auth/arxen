import type { AccessControlDatabase } from '../database'
export async function relationshipTieExists(db: AccessControlDatabase, subjectUserId: string, relation: string, resourceInstanceId: string): Promise<boolean> {
  return (await db.relationshipTie.findUnique({ where: { subjectUserId_relation_resourceInstanceId: { subjectUserId, relation, resourceInstanceId } }, select: { id: true } })) !== null
}
