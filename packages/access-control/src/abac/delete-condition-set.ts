import type { AccessControlDatabase } from '../database'
import { ConditionSetNotFoundError } from '../errors'
export async function deleteConditionSet(db: AccessControlDatabase, conditionSetId: string): Promise<void> {
  if ((await db.conditionSet.deleteMany({ where: { id: conditionSetId } })).count === 0) throw new ConditionSetNotFoundError(conditionSetId)
}
