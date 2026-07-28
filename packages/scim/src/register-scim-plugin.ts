import { readFileSync } from 'node:fs'
import type { Contract, PluginDefinition } from '@arxen/core'
import { requireScimDatabase, type ScimDatabase } from './database'
import { createScimRouter } from './router'
import * as service from './service'
import type { ScimClient, ScimContract, ScimOptions } from './types'
const schema = readFileSync(new URL('../prisma/scim.prisma', import.meta.url), 'utf8')
export function scim(options: ScimOptions): PluginDefinition<ScimContract, Record<string, Contract>, ScimClient, 'scim'> { let db: ScimDatabase | undefined; const database = () => { if (!db) throw new Error('SCIM plugin has not been initialized.'); return db }; return { name: 'scim', provides: {}, requires: ['identity'], optional: ['organization', 'accessControl'], schema: { prisma: schema }, init: ({ database: authDatabase }) => { db = requireScimDatabase(authDatabase) }, client: { scim: { get router() { return createScimRouter(database(), options.bearerToken) }, users: { list: (email) => service.listScimUsers(database(), email), get: (id) => service.getScimUser(database(), id), upsert: (input) => service.upsertScimUser(database(), input), deactivate: (id) => service.deactivateScimUser(database(), id) }, groups: { listMappings: () => service.listScimGroupMappings(database()), setMapping: (input) => service.setScimGroupMapping(database(), input), sync: (input) => service.syncScimGroup(database(), input) } } } } }
