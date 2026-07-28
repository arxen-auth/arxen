import type { AccessControlDatabase } from '../database'
import type { AccessControlPrincipal, ConditionSetRecord, ResourceRecord } from '../types'
import { relationshipTieExists } from '../rebac/relationship-tie-exists'
import { evaluateComparisonClause } from './compare-clause'
import { fetchResourceAttributes } from './fetch-resource-attributes'
export async function evaluateConditionSet(db: AccessControlDatabase, conditionSet: ConditionSetRecord, resource: ResourceRecord, principal: AccessControlPrincipal, resourceId: string | undefined): Promise<boolean> {
  if (conditionSet.conditions.length && !resourceId) return false
  const needsAttributes = conditionSet.conditions.some((clause) => clause.type === 'comparison')
  const attributes = needsAttributes && resourceId && resource.attributeLookupUrl && resource.attributeLookupSecret ? await fetchResourceAttributes({ attributeLookupUrl: resource.attributeLookupUrl, attributeLookupSecret: resource.attributeLookupSecret }, resourceId) : needsAttributes ? null : {}
  for (const clause of conditionSet.conditions) {
    if (clause.type === 'comparison') { if (!attributes || !evaluateComparisonClause(clause, attributes, principal)) return false }
    else if (!(await relationshipTieExists(db, principal.userId, clause.relation, resourceId!))) return false
  }
  return true
}
