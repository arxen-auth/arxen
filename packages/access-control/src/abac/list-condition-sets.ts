import type { AccessControlDatabase } from '../database'
import type { ConditionSetRecord, PolicyRecord } from '../types'
export async function listConditionSets(db: AccessControlDatabase, accessProfileId?: string): Promise<{ conditionSet: ConditionSetRecord; policy: PolicyRecord }[]> {
  const policies = await db.policy.findMany({ where: { ...(accessProfileId ? { accessProfileId } : {}), conditionSetId: { not: null } }, include: { conditionSet: true }, orderBy: { createdAt: 'desc' } })
  return policies.filter((policy) => policy.conditionSet).map((policy) => ({ conditionSet: { id: policy.conditionSet.id, name: policy.conditionSet.name, conditions: policy.conditionSet.conditions, createdAt: policy.conditionSet.createdAt }, policy: { id: policy.id, accessProfileId: policy.accessProfileId, resourceId: policy.resourceId, actionId: policy.actionId, conditionSetId: policy.conditionSetId, createdAt: policy.createdAt } }))
}
