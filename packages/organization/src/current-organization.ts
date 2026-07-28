import type { OrganizationDatabase } from './database'
import { findOrCreatePersonalOrganization } from './find-or-create-personal-organization'
import type { OrganizationPrincipal, OrganizationRecord } from './types'
export function currentOrganization(db: OrganizationDatabase, principal: OrganizationPrincipal): Promise<OrganizationRecord> { return findOrCreatePersonalOrganization(db, principal.userId) }
