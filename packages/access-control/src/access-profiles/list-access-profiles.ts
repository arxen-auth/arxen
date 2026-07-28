import type { AccessControlDatabase } from '../database'
import type { AccessProfileRecord } from '../types'
import { toAccessProfileRecord } from './mapper'
export type ListAccessProfilesOptions = { organizationId?: string | null }
export async function listAccessProfiles(db: AccessControlDatabase, options: ListAccessProfilesOptions = {}): Promise<AccessProfileRecord[]> {
  return (await db.accessProfile.findMany({ where: 'organizationId' in options ? { organizationId: options.organizationId } : {}, orderBy: { name: 'asc' } })).map(toAccessProfileRecord)
}
