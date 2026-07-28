import type { AccessControlDatabase } from '../database'
import { AccessProfileNotFoundError } from '../errors'
import { invalidateGrantsForAccessProfile } from '../cache/grants-cache'
export async function deleteAccessProfile(db: AccessControlDatabase, accessProfileId: string): Promise<void> {
  if (!(await db.accessProfile.findFirst({ where: { id: accessProfileId } }))) throw new AccessProfileNotFoundError(accessProfileId)
  await invalidateGrantsForAccessProfile(db, accessProfileId)
  await db.accessProfile.delete({ where: { id: accessProfileId } })
}
