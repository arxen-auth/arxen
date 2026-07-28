/**
 * A tiny network-free fake for consumer tests. Permissions fail closed unless
 * explicitly granted, which keeps tests from accidentally accepting access.
 */
export type TestAuth = {
  setUser(user: { id: string; [key: string]: unknown } | null): void
  grant(input: { userId: string; action: string; resource: string }): void
  revoke(input: { userId: string; action: string; resource: string }): void
  fetch(path: string, init?: RequestInit): Promise<Response>
}

export function createTestAuth(): TestAuth {
  let user: { id: string; [key: string]: unknown } | null = null
  const grants = new Set<string>()
  const key = (input: { userId: string; action: string; resource: string }) => `${input.userId}:${input.action}:${input.resource}`

  return {
    setUser(nextUser) { user = nextUser },
    grant(input) { grants.add(key(input)) },
    revoke(input) { grants.delete(key(input)) },
    async fetch(path, init = {}) {
      const body = typeof init.body === 'string' ? JSON.parse(init.body) as Record<string, unknown> : {}
      if (path.endsWith('/session')) return Response.json(user ? { user, session: { id: 'test-session' } } : null)
      if (!user) return Response.json({ error: 'Unauthenticated' }, { status: 401 })
      if (path.endsWith('/check')) {
        const action = typeof body.action === 'string' ? body.action : ''
        const resource = typeof body.resource === 'string' ? body.resource : ''
        return Response.json({ allowed: grants.has(key({ userId: user.id, action, resource })) })
      }
      if (path.endsWith('/check-bulk') && Array.isArray(body.checks)) {
        return Response.json(body.checks.map((item) => {
          const check = item as { action?: string; resource?: string; resourceId?: string }
          return { ...check, allow: grants.has(key({ userId: user!.id, action: check.action ?? '', resource: check.resource ?? '' })) }
        }))
      }
      return Response.json({ error: 'Not found' }, { status: 404 })
    },
  }
}
