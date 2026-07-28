import type { AccessControlDatabase } from '../database'
import type { AccessControlPrincipal, ConditionSetRecord, ResourceRecord } from '../types'
import { evaluateConditionSet } from '../abac/evaluate-condition-set'
export async function evaluatePolicyConstraints(db: AccessControlDatabase, accessProfileId: string, resource: string, action: string, principal: AccessControlPrincipal, resourceId: string | undefined): Promise<boolean> {
  const policies = await db.policy.findMany({ where: { accessProfileId, conditionSetId: { not: null }, resource: { name: resource }, action: { name: action } }, include: { conditionSet: true, resource: true } })
  for (const policy of policies) {
    if (!policy.conditionSet || !policy.resource) continue
    const conditionSet: ConditionSetRecord = { id: policy.conditionSet.id, name: policy.conditionSet.name, conditions: policy.conditionSet.conditions, createdAt: policy.conditionSet.createdAt }
    const resourceRecord: ResourceRecord = { id: policy.resource.id, name: policy.resource.name, description: policy.resource.description, deprecatedAt: policy.resource.deprecatedAt, createdAt: policy.resource.createdAt, attributeLookupUrl: policy.resource.attributeLookupUrl, attributeLookupSecret: policy.resource.attributeLookupSecret }
    if (!(await evaluateConditionSet(db, conditionSet, resourceRecord, principal, resourceId))) return false
  }
  return true
}
