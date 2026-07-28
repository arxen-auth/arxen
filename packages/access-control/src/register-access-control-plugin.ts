import { readFileSync } from 'node:fs'
import type { Contract, PluginDefinition } from '@arxen/core'
import { check } from './check/check'
import { checkBulk } from './check/check-bulk'
import { checkFilter } from './check/check-filter'
import { requireAccessControlDatabase, type AccessControlDatabase } from './database'
import { assignAccessProfile } from './access-profile-assignments/assign-access-profile'
import { unassignAccessProfile } from './access-profile-assignments/unassign-access-profile'
import { listAssignmentsByPrincipal } from './access-profile-assignments/list-assignments-by-principal'
import { createAccessProfile } from './access-profiles/create-access-profile'
import { updateAccessProfileGrants } from './access-profiles/update-access-profile-grants'
import { cloneAccessProfile } from './access-profiles/clone-access-profile'
import { deleteAccessProfile } from './access-profiles/delete-access-profile'
import { listAccessProfiles } from './access-profiles/list-access-profiles'
import { registerAction } from './actions/register-action'
import { createConditionSet } from './abac/create-condition-set'
import { deleteConditionSet } from './abac/delete-condition-set'
import { listConditionSets } from './abac/list-condition-sets'
import { writeRelationshipTie } from './rebac/write-relationship-tie'
import { deleteRelationshipTie } from './rebac/delete-relationship-tie'
import { listRelationshipTies } from './rebac/list-relationship-ties'
import { deprecateResource } from './resources/deprecate-resource'
import { listResources } from './resources/list-resources'
import { registerResource } from './resources/register-resource'
import type { AccessControlContract, AccessControlPrincipal, CheckOptions } from './types'
import type { DefinedSchema } from './define-schema'

const schema = readFileSync(new URL('../prisma/access-control.prisma', import.meta.url), 'utf8')
type Bound<T> = T extends (database: any, ...args: infer Args) => infer Result ? (...args: Args) => Result : never
export type AccessControlClient = { accessControl: {
  check(principal: AccessControlPrincipal, action: string, resource: string, options?: CheckOptions): Promise<boolean>
  checkBulk(principal: AccessControlPrincipal, checks: Parameters<typeof checkBulk>[2], options?: CheckOptions): ReturnType<typeof checkBulk>
  filter(principal: AccessControlPrincipal, action: string, resource: string, resourceIds: string[], options?: CheckOptions): ReturnType<typeof checkFilter>
  enforce(principal: AccessControlPrincipal, action: string, resource: string, options?: CheckOptions): Promise<void>
  resources: { register: Bound<typeof registerResource>; deprecate: Bound<typeof deprecateResource>; list: Bound<typeof listResources>; registerAction: Bound<typeof registerAction> }
  profiles: { create: Bound<typeof createAccessProfile>; updateGrants: Bound<typeof updateAccessProfileGrants>; clone: Bound<typeof cloneAccessProfile>; delete: Bound<typeof deleteAccessProfile>; list: Bound<typeof listAccessProfiles> }
  assignments: { assign: Bound<typeof assignAccessProfile>; unassign: Bound<typeof unassignAccessProfile>; listByPrincipal: Bound<typeof listAssignmentsByPrincipal> }
  conditionSets: { create: Bound<typeof createConditionSet>; delete: Bound<typeof deleteConditionSet>; list: Bound<typeof listConditionSets> }
  relationshipTies: { write: Bound<typeof writeRelationshipTie>; delete: Bound<typeof deleteRelationshipTie>; list: Bound<typeof listRelationshipTies> }
  schema: { push(): Promise<void>; pull(): Promise<DefinedSchema> }
} }
export type AccessControlOptions = { schema?: DefinedSchema }
export function accessControl(options: AccessControlOptions = {}): PluginDefinition<AccessControlContract, Record<string, Contract>, AccessControlClient, 'accessControl'> {
  let db: AccessControlDatabase | undefined
  let organizationContract: CheckOptions['organizationContract']
  const database = () => { if (!db) throw new Error('Access Control plugin has not been initialized.'); return db }
  const defaultCheckOptions = (): CheckOptions => ({ organizationContract })
  const contract: AccessControlContract = { check: (principal, action, resource, checkOptions) => check(database(), principal, action, resource, { ...defaultCheckOptions(), ...checkOptions }) }
  const withDb = <T extends (database: AccessControlDatabase, ...args: any[]) => any>(fn: T): Bound<T> => ((...args: any[]) => fn(database(), ...args)) as Bound<T>
  const pushSchema = async () => {
    for (const definition of options.schema?.resources ?? []) {
      const resource = await registerResource(database(), definition)
      for (const name of definition.actions) await registerAction(database(), { resourceId: resource.id, name })
    }
  }
  const pullSchema = async (): Promise<DefinedSchema> => {
    const resources = await listResources(database(), { includeDeprecated: true })
    return { resources: await Promise.all(resources.map(async (resource) => ({ name: resource.name, description: resource.description ?? undefined, actions: (await database().action.findMany({ where: { resourceId: resource.id, deprecatedAt: null }, orderBy: { name: 'asc' } })).map((action) => action.name) }))) }
  }
  return { name: 'accessControl', provides: contract, requires: ['identity'], optional: ['organization'], schema: { prisma: schema }, init: ({ database: authDatabase, contracts }) => { db = requireAccessControlDatabase(authDatabase); organizationContract = contracts.organization as CheckOptions['organizationContract'] }, client: { accessControl: {
    check: contract.check, checkBulk: (principal, checks, checkOptions) => checkBulk(database(), principal, checks, { ...defaultCheckOptions(), ...checkOptions }), filter: (principal, action, resource, ids, checkOptions) => checkFilter(database(), principal, action, resource, ids, { ...defaultCheckOptions(), ...checkOptions }),
    enforce: async (principal, action, resource, checkOptions) => { if (!(await contract.check(principal, action, resource, checkOptions))) throw new Error(`Access denied: ${action} ${resource}`) },
    resources: { register: withDb(registerResource), deprecate: withDb(deprecateResource), list: withDb(listResources), registerAction: withDb(registerAction) },
    profiles: { create: withDb(createAccessProfile), updateGrants: withDb(updateAccessProfileGrants), clone: withDb(cloneAccessProfile), delete: withDb(deleteAccessProfile), list: withDb(listAccessProfiles) },
    assignments: { assign: withDb(assignAccessProfile), unassign: withDb(unassignAccessProfile), listByPrincipal: withDb(listAssignmentsByPrincipal) },
    conditionSets: { create: withDb(createConditionSet), delete: withDb(deleteConditionSet), list: withDb(listConditionSets) }, relationshipTies: { write: withDb(writeRelationshipTie), delete: withDb(deleteRelationshipTie), list: withDb(listRelationshipTies) }, schema: { push: pushSchema, pull: pullSchema },
  } } }
}
