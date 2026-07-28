import type { AccessControlDatabase } from '../database'
import { computeGrantsMap, type GrantsMap } from './compute-grants-map'
import { getCachedGrants, setCachedGrants } from '../cache/grants-cache'

// A bounded cache is introduced with the plugin's registration task. This
// helper already owns the cache boundary so its public evaluation semantics do
// not need to change when invalidation is added.
export async function resolveGrantsMap(
  db: AccessControlDatabase,
  organizationId: string,
  userId: string,
  skipCache = false
): Promise<GrantsMap> {
  if (!skipCache) {
    const cached = getCachedGrants(organizationId, userId)
    if (cached) return cached
  }
  const grants = await computeGrantsMap(db, organizationId, userId)
  if (!skipCache) setCachedGrants(organizationId, userId, grants)
  return grants
}
