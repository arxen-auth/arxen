import type { AccessControlDatabase } from '../database'
import type { ResourceRecord } from '../types'
import { toResourceRecord } from './mapper'

export type ListResourcesOptions = { includeDeprecated?: boolean }

export async function listResources(
  db: AccessControlDatabase,
  options: ListResourcesOptions = {}
): Promise<ResourceRecord[]> {
  const rows = await db.resource.findMany({
    where: options.includeDeprecated ? {} : { deprecatedAt: null },
    orderBy: { name: 'asc' },
  })
  return rows.map(toResourceRecord)
}
