import assert from 'node:assert/strict'
import test from 'node:test'
import { createLocalApiRouter } from './local-api-router'

test('local API registers the browser-safe session, access, and organization surface', () => {
  const calls: string[] = []
  const auth = {
    api: { getSession: async ({ headers }: { headers: Headers }) => headers.get('cookie') === 'session=yes' ? { user: { id: 'user_1', email: 'person@example.test' }, session: { id: 'session_1' } } : null },
    accessControl: {
      check: async (principal: { userId: string }, action: string, resource: string) => principal.userId === 'user_1' && action === 'read' && resource === 'document',
      checkBulk: async (_principal: { userId: string }, checks: Array<{ action: string; resource: string }>) => checks.map((check) => ({ ...check, allow: check.action === 'read' })),
    },
    organization: {
      list: async () => [{ id: 'org_1', name: 'Acme', type: 'workspace' }],
      switch: async ({ organizationId }: { userId: string; organizationId: string }) => { calls.push(organizationId); return { id: organizationId, name: 'Acme', type: 'workspace' } },
    },
  }
  const router = createLocalApiRouter(auth)
  const routes = (router as unknown as { stack: Array<{ route?: { path: string; methods: Record<string, boolean> } }> }).stack
    .flatMap((layer) => layer.route ? [{ path: layer.route.path, methods: Object.keys(layer.route.methods) }] : [])
  assert.deepEqual(routes, [
    { path: '/session', methods: ['get'] },
    { path: '/check', methods: ['post'] },
    { path: '/check-bulk', methods: ['post'] },
    { path: '/organizations', methods: ['get'] },
    { path: '/organizations/switch', methods: ['post'] },
  ])
})
