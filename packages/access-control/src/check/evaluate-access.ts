import type { AccessControlDatabase } from '../database'
import type { AccessControlPrincipal, CheckDecision, CheckOptions } from '../types'
import { resolveGrantsMap } from './resolve-grants-map'
import { resolveOrganizationId } from './resolve-organization-id'
import { evaluatePolicyConstraints } from './evaluate-policy-constraints'

export async function evaluateAccess(
  db: AccessControlDatabase,
  principal: AccessControlPrincipal,
  action: string,
  resource: string,
  options: CheckOptions = {}
): Promise<CheckDecision> {
  const organizationId = await resolveOrganizationId(principal, options.organizationContract, options.organizationId)
  const grants = await resolveGrantsMap(db, organizationId, principal.userId, options.skipCache)
  const matchedAccessProfileId = grants[resource]?.[action]
  if (!matchedAccessProfileId) return { allow: false, organizationId }
  const allow = await evaluatePolicyConstraints(db, matchedAccessProfileId, resource, action, principal, options.resourceId)
  return allow ? { allow: true, organizationId, matchedAccessProfileId } : { allow: false, organizationId }
}
