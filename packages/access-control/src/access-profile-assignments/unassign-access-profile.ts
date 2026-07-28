import type { AccessControlDatabase } from '../database'
import { invalidateGrants } from '../cache/grants-cache'
export type UnassignAccessProfileInput = { accessProfileId: string; userId: string; organizationId: string }
export async function unassignAccessProfile(db: AccessControlDatabase, input: UnassignAccessProfileInput): Promise<void> {
  await db.accessProfileAssignment.deleteMany({ where: input })
  invalidateGrants(input.organizationId, input.userId)
}
