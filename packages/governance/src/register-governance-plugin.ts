import { readFileSync } from 'node:fs'
import type { Contract, PluginDefinition } from '@arxen/core'
import { requireGovernanceDatabase, type GovernanceDatabase } from './database'
import type { AuditEntry, GovernanceContract } from './types'

const schema = readFileSync(new URL('../prisma/governance.prisma', import.meta.url), 'utf8')
const clean = (value: unknown): unknown => {
  if (value === undefined) return null
  const encoded = JSON.stringify(value, (key, item) => /password|secret|token/i.test(key) ? '[redacted]' : item)
  return encoded === undefined ? null : JSON.parse(encoded)
}

export function governance(): PluginDefinition<GovernanceContract, Record<string, Contract>, { governance: any }, 'governance'> {
  let db: GovernanceDatabase | undefined
  const database = () => { if (!db) throw new Error('Governance plugin has not been initialized.'); return db }
  const deliver = async (event: string, payload: unknown) => {
    const subscriptions = await database().webhookSubscription.findMany({ where: { status: 'ACTIVE' } })
    await Promise.allSettled(subscriptions.filter((subscription) => subscription.subscribedEvents.includes(event) || subscription.subscribedEvents.includes('*')).map((subscription) => fetch(subscription.url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-arxen-webhook-secret': subscription.secret, 'x-arxen-event': event }, body: JSON.stringify(payload), signal: AbortSignal.timeout(5_000) })))
  }
  const recordAudit: GovernanceContract['recordAudit'] = async (actorId, action, diff = null, target = {}) => {
    const row = await database().auditLogEntry.create({ data: { actorId, action, targetType: target.type, targetId: target.id, diff: clean(diff) as any } })
    const entry = { ...row, diff: row.diff ?? null } as AuditEntry
    void deliver(action, entry)
    return entry
  }
  const contract: GovernanceContract = {
    recordAudit,
    isFlagEnabled: async (key) => (await database().featureFlag.findUnique({ where: { key } }))?.enabled ?? false,
    setFlag: async (key, enabled, rolloutRules) => { await database().featureFlag.upsert({ where: { key }, create: { key, enabled, rolloutRules: rolloutRules as any }, update: { enabled, rolloutRules: rolloutRules as any } }); await recordAudit(null, 'featureflag.updated', { key, enabled }) },
  }
  const wrap = (object: any, method: string, action: string) => {
    if (!object?.[method] || object[method].__arxenAudited) return
    const original = object[method]
    const audited = async (...args: any[]) => { const result = await original(...args); const input = args[0] ?? {}; const actorId = input.userId ?? input.actorId ?? input.createdBy ?? null; const targetId = result?.id ?? input.id ?? input.resourceId ?? input.accessProfileId ?? input.nodeId ?? null; await recordAudit(actorId, action, { input: clean(input), result: clean(result) }, { type: action.split('.')[0], id: targetId }); return result }
    audited.__arxenAudited = true; object[method] = audited
  }
  return { name: 'governance', provides: contract, requires: ['identity'], optional: ['organization', 'accessControl'], schema: { prisma: schema }, init: ({ database: authDatabase }) => { db = requireGovernanceDatabase(authDatabase) }, bind: ({ clients }) => {
    const identity = (clients.identity as any)?.identity; wrap(identity, 'register', 'identity.user.registered'); wrap(identity, 'signOut', 'identity.session.signed_out')
    const organization = (clients.organization as any)?.organization; for (const [method, action] of [['create', 'organization.created'], ['invite', 'membership.invited'], ['accept', 'membership.accepted'], ['switch', 'organization.switched']] as const) wrap(organization, method, action)
    for (const [method, action] of [['createNode', 'hierarchy.node.created'], ['renameNode', 'hierarchy.node.renamed'], ['moveNode', 'hierarchy.node.moved'], ['deleteNode', 'hierarchy.node.deleted'], ['setMembershipNode', 'hierarchy.membership.placed']] as const) wrap(organization?.hierarchy, method, action)
    const access = (clients.accessControl as any)?.accessControl
    for (const [object, methods] of [[access?.resources, [['register', 'schema.resource.registered'], ['deprecate', 'schema.resource.deprecated'], ['registerAction', 'schema.action.registered']]], [access?.profiles, [['create', 'accessprofile.created'], ['updateGrants', 'accessprofile.updated'], ['clone', 'accessprofile.cloned'], ['delete', 'accessprofile.deleted']]], [access?.assignments, [['assign', 'accessprofile.assigned'], ['unassign', 'accessprofile.unassigned']]], [access?.conditionSets, [['create', 'condition-set.created'], ['delete', 'condition-set.deleted']]], [access?.relationshipTies, [['write', 'relationship-tie.written'], ['delete', 'relationship-tie.deleted']]]] as const) for (const [method, action] of methods) wrap(object, method, action)
  }, client: { governance: { auditLog: { list: () => database().auditLogEntry.findMany({ orderBy: { createdAt: 'desc' } }) }, flags: { isEnabled: contract.isFlagEnabled, set: contract.setFlag }, webhooks: { create: async (input: any) => { const row = await database().webhookSubscription.create({ data: input }); await recordAudit(null, 'webhook.created', { id: row.id }, { type: 'webhook', id: row.id }); return row }, list: () => database().webhookSubscription.findMany({ orderBy: { createdAt: 'desc' } }), remove: async (id: string) => { await database().webhookSubscription.delete({ where: { id } }); await recordAudit(null, 'webhook.deleted', { id }, { type: 'webhook', id }) } } } } }
}
