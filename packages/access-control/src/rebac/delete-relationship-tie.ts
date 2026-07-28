import type { AccessControlDatabase } from '../database'
import { RelationshipTieNotFoundError } from '../errors'
export async function deleteRelationshipTie(db: AccessControlDatabase, relationshipTieId: string): Promise<void> {
  if ((await db.relationshipTie.deleteMany({ where: { id: relationshipTieId } })).count === 0) throw new RelationshipTieNotFoundError(relationshipTieId)
}
