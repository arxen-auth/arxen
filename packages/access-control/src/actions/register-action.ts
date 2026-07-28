import type { AccessControlDatabase } from '../database'
import type { ActionRecord } from '../types'
export type RegisterActionInput = { resourceId: string; name: string }
export async function registerAction(db: AccessControlDatabase, input: RegisterActionInput): Promise<ActionRecord> {
  const row = await db.action.upsert({ where: { resourceId_name: input }, create: input, update: { deprecatedAt: null } })
  return { id: row.id, resourceId: row.resourceId, name: row.name, deprecatedAt: row.deprecatedAt, createdAt: row.createdAt }
}
