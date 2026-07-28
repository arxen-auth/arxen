import type { AccessControlDatabase } from '../database'
import { AccessProfileNotFoundError, InvalidGrantError } from '../errors'
import type { ConditionClause, ConditionSetRecord, PolicyRecord } from '../types'
import { validateConditionClauses } from './validate-condition-clauses'
export type CreateConditionSetInput = { accessProfileId: string; resourceId: string; actionId: string; name: string; conditions: ConditionClause[] }
export async function createConditionSet(db: AccessControlDatabase, input: CreateConditionSetInput): Promise<{ conditionSet: ConditionSetRecord; policy: PolicyRecord }> {
  const profile = await db.accessProfile.findFirst({ where: { id: input.accessProfileId }, include: { grants: { where: { resourceId: input.resourceId } } } })
  if (!profile) throw new AccessProfileNotFoundError(input.accessProfileId)
  if (!profile.grants[0]?.actionIds.includes(input.actionId)) throw new InvalidGrantError(`Access Profile "${input.accessProfileId}" does not grant this action.`)
  validateConditionClauses(input.conditions)
  const conditionSet = await db.conditionSet.create({ data: { name: input.name, conditions: input.conditions } })
  const policy = await db.policy.create({ data: { accessProfileId: input.accessProfileId, resourceId: input.resourceId, actionId: input.actionId, conditionSetId: conditionSet.id } })
  return { conditionSet: { id: conditionSet.id, name: conditionSet.name, conditions: conditionSet.conditions, createdAt: conditionSet.createdAt }, policy: { id: policy.id, accessProfileId: policy.accessProfileId, resourceId: policy.resourceId, actionId: policy.actionId, conditionSetId: policy.conditionSetId, createdAt: policy.createdAt } }
}
