import type { AccessControlDatabase } from '../database'
import { AccessProfileNotFoundError, InvalidGrantError } from '../errors'
import type { GrantInput, ProfileGrantRecord } from '../types'
import { toProfileGrantRecord } from './mapper'
import { invalidateGrantsForAccessProfile } from '../cache/grants-cache'

export async function updateAccessProfileGrants(db: AccessControlDatabase, accessProfileId: string, grants: GrantInput[]): Promise<ProfileGrantRecord[]> {
  const profile = await db.accessProfile.findFirst({ where: { id: accessProfileId } })
  if (!profile) throw new AccessProfileNotFoundError(accessProfileId)
  const nonEmpty = grants.filter((grant) => grant.actionIds.length > 0)
  const resources = await db.resource.findMany({ where: { id: { in: [...new Set(nonEmpty.map((grant) => grant.resourceId))] } }, include: { actions: true } })
  const byId = new Map(resources.map((resource) => [resource.id, resource]))
  for (const grant of nonEmpty) {
    const resource = byId.get(grant.resourceId)
    if (!resource) throw new InvalidGrantError(`resourceId "${grant.resourceId}" is not registered.`)
    const actionIds = new Set(resource.actions.map((action: any) => action.id))
    for (const actionId of grant.actionIds) if (!actionIds.has(actionId)) throw new InvalidGrantError(`actionId "${actionId}" does not belong to resource "${resource.name}".`)
  }
  await db.profileGrant.deleteMany({ where: { accessProfileId } })
  if (nonEmpty.length) await db.profileGrant.createMany({ data: nonEmpty.map((grant) => ({ accessProfileId, resourceId: grant.resourceId, actionIds: grant.actionIds })) })
  const rows = nonEmpty.length ? await db.profileGrant.findMany({ where: { accessProfileId } }) : []
  await invalidateGrantsForAccessProfile(db, accessProfileId)
  return rows.map(toProfileGrantRecord)
}
