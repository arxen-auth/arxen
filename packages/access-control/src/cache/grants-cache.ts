import type { GrantsMap } from '../check/compute-grants-map'

const entries = new Map<string, { value: GrantsMap; expiresAt: number }>()
const TTL_MS = 5 * 60_000
const MAX_ENTRIES = 1_000
const key = (organizationId: string, userId: string) => `${organizationId}:${userId}`

export function getCachedGrants(organizationId: string, userId: string): GrantsMap | null {
  const entry = entries.get(key(organizationId, userId))
  if (!entry || entry.expiresAt < Date.now()) { if (entry) entries.delete(key(organizationId, userId)); return null }
  return entry.value
}
export function setCachedGrants(organizationId: string, userId: string, value: GrantsMap): void {
  if (entries.size >= MAX_ENTRIES) entries.delete(entries.keys().next().value!)
  entries.set(key(organizationId, userId), { value, expiresAt: Date.now() + TTL_MS })
}
export function invalidateGrants(organizationId: string, userId: string): void { entries.delete(key(organizationId, userId)) }
export async function invalidateGrantsForAccessProfile(db: { accessProfileAssignment: { findMany(args: any): Promise<any[]> } }, accessProfileId: string): Promise<void> {
  const assignments = await db.accessProfileAssignment.findMany({ where: { accessProfileId }, select: { organizationId: true, userId: true } })
  for (const assignment of assignments) invalidateGrants(assignment.organizationId, assignment.userId)
}
