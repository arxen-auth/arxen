import type { AccessControlDatabase } from '../database'
import { AccessProfileNotFoundError } from '../errors'
import type { AccessProfileRecord } from '../types'
import { toAccessProfileRecord } from './mapper'
export type CloneAccessProfileInput = { name: string; organizationId?: string | null; createdBy?: string }
export async function cloneAccessProfile(db: AccessControlDatabase, sourceAccessProfileId: string, input: CloneAccessProfileInput): Promise<AccessProfileRecord> {
  const source = await db.accessProfile.findFirst({ where: { id: sourceAccessProfileId }, include: { grants: true } })
  if (!source) throw new AccessProfileNotFoundError(sourceAccessProfileId)
  const created = await db.accessProfile.create({ data: { organizationId: 'organizationId' in input ? input.organizationId ?? null : source.organizationId, name: input.name, description: source.description, isSystemDefined: false, createdBy: input.createdBy } })
  if (source.grants.length) await db.profileGrant.createMany({ data: source.grants.map((grant: any) => ({ accessProfileId: created.id, resourceId: grant.resourceId, actionIds: grant.actionIds })) })
  return toAccessProfileRecord(created)
}
