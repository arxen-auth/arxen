import type { AccessControlDatabase } from '../database'
import type { AccessControlPrincipal, CheckOptions } from '../types'
import { evaluateAccess } from './evaluate-access'

// RBAC makes a decision on a resource type, so all instance ids are returned
// on an allow. Later ABAC/ReBAC layers narrow this list without changing this
// signature.
export async function checkFilter(
  db: AccessControlDatabase,
  principal: AccessControlPrincipal,
  action: string,
  resource: string,
  resourceIds: string[],
  options: CheckOptions = {}
): Promise<string[]> {
  const allowed = await Promise.all(resourceIds.map(async (resourceId) => (await evaluateAccess(db, principal, action, resource, { ...options, resourceId })).allow ? resourceId : undefined))
  return allowed.filter((resourceId): resourceId is string => resourceId !== undefined)
}
