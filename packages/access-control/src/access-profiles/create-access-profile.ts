import type { AccessControlDatabase } from '../database'
import type { AccessProfileRecord } from '../types'
import { toAccessProfileRecord } from './mapper'

export type CreateAccessProfileInput = { organizationId: string | null; name: string; description?: string; isSystemDefined?: boolean; createdBy?: string }
export async function createAccessProfile(db: AccessControlDatabase, input: CreateAccessProfileInput): Promise<AccessProfileRecord> {
  return toAccessProfileRecord(await db.accessProfile.create({ data: { organizationId: input.organizationId, name: input.name, description: input.description, isSystemDefined: input.isSystemDefined ?? false, createdBy: input.createdBy } }))
}
