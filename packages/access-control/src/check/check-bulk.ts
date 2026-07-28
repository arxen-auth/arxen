import type { AccessControlDatabase } from '../database'
import type { AccessControlPrincipal, BulkCheckInput, BulkCheckResult, CheckOptions } from '../types'
import { resolveGrantsMap } from './resolve-grants-map'
import { resolveOrganizationId } from './resolve-organization-id'
import { evaluatePolicyConstraints } from './evaluate-policy-constraints'

export async function checkBulk(
  db: AccessControlDatabase,
  principal: AccessControlPrincipal,
  checks: BulkCheckInput[],
  options: CheckOptions = {}
): Promise<BulkCheckResult[]> {
  const organizationId = await resolveOrganizationId(principal, options.organizationContract, options.organizationId)
  const grants = await resolveGrantsMap(db, organizationId, principal.userId, options.skipCache)
  return Promise.all(checks.map(async (entry) => {
    const profileId = grants[entry.resource]?.[entry.action]
    return { ...entry, allow: profileId ? await evaluatePolicyConstraints(db, profileId, entry.resource, entry.action, principal, entry.resourceId) : false }
  }))
}
