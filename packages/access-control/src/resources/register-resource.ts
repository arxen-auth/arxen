import type { AccessControlDatabase } from '../database'
import type { ResourceRecord } from '../types'
import { toResourceRecord } from './mapper'

export type RegisterResourceInput = { name: string; description?: string; attributeLookupUrl?: string | null; attributeLookupSecret?: string | null }

// Resource registration is additive and idempotent. Re-registering brings a
// deprecated resource back into the active schema; it never deletes rows.
export async function registerResource(
  db: AccessControlDatabase,
  input: RegisterResourceInput
): Promise<ResourceRecord> {
  const row = await db.resource.upsert({
    where: { name: input.name },
    create: { name: input.name, description: input.description, attributeLookupUrl: input.attributeLookupUrl ?? undefined, attributeLookupSecret: input.attributeLookupSecret ?? undefined },
    update: { description: input.description, deprecatedAt: null, ...(input.attributeLookupUrl !== undefined ? { attributeLookupUrl: input.attributeLookupUrl, attributeLookupSecret: input.attributeLookupSecret } : {}) },
  })
  return toResourceRecord(row)
}
