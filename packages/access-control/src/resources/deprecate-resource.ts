import type { AccessControlDatabase } from '../database'
import type { ResourceRecord } from '../types'
import { ResourceNotFoundError, SchemaEntityInUseError } from '../errors'
import { toResourceRecord } from './mapper'

export type DeprecateResourceOptions = { force?: boolean }

export async function deprecateResource(
  db: AccessControlDatabase,
  resourceId: string,
  options: DeprecateResourceOptions = {}
): Promise<ResourceRecord> {
  const resource = await db.resource.findFirst({ where: { id: resourceId } })
  if (!resource) throw new ResourceNotFoundError(resourceId)

  // Profile grants are deliberately retained so historical configuration can
  // be inspected; a deprecated Resource simply stops participating in checks.
  const grantCount = await db.profileGrant.count({ where: { resourceId } })
  if (grantCount > 0 && !options.force) throw new SchemaEntityInUseError(`Resource "${resource.name}"`, grantCount)

  return toResourceRecord(await db.resource.update({ where: { id: resourceId }, data: { deprecatedAt: new Date() } }))
}
