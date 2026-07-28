import { Router, type Request, type Router as ExpressRouter } from 'express'

/** The small browser-safe API boundary consumed by @arxen/react. */
export type LocalApiAuth = {
  api: { getSession(input: { headers: Headers }): Promise<{ user?: { id: string; [key: string]: unknown }; session?: unknown } | null> }
  accessControl?: {
    check(principal: { userId: string }, action: string, resource: string, options?: { organizationId?: string; resourceId?: string }): Promise<boolean>
    checkBulk(principal: { userId: string }, checks: Array<{ action: string; resource: string; resourceId?: string }>, options?: { organizationId?: string }): Promise<unknown>
  }
  organization?: {
    list(principal: { userId: string }): Promise<unknown>
    switch(input: { userId: string; organizationId: string }): Promise<unknown>
  }
}

function requestHeaders(request: Request): Headers {
  const headers = new Headers()
  for (const [name, value] of Object.entries(request.headers)) {
    if (Array.isArray(value)) headers.set(name, value.join(', '))
    else if (value !== undefined) headers.set(name, value)
  }
  return headers
}

async function sessionFor(auth: LocalApiAuth, request: Request) {
  return auth.api.getSession({ headers: requestHeaders(request) })
}

async function principalFor(auth: LocalApiAuth, request: Request): Promise<{ userId: string } | null> {
  const session = await sessionFor(auth, request)
  return session?.user?.id ? { userId: session.user.id } : null
}

/**
 * Creates an Express router to mount beside `auth.handler`.
 *
 * The router intentionally exposes only browser-facing operations; database
 * adapters and plugin implementations never enter a client bundle.
 */
export function createLocalApiRouter(auth: LocalApiAuth): ExpressRouter {
  const router = Router()

  router.get('/session', async (request, response, next) => {
    try { response.json(await sessionFor(auth, request)) } catch (error) { next(error) }
  })

  router.post('/check', async (request, response, next) => {
    try {
      const principal = await principalFor(auth, request)
      if (!principal) return response.status(401).json({ error: 'Unauthenticated' })
      if (!auth.accessControl) return response.status(404).json({ error: 'Access Control is not installed' })
      const { action, resource, organizationId, resourceId } = request.body ?? {}
      if (typeof action !== 'string' || typeof resource !== 'string') return response.status(400).json({ error: 'action and resource are required' })
      response.json({ allowed: await auth.accessControl.check(principal, action, resource, { organizationId, resourceId }) })
    } catch (error) { next(error) }
  })

  router.post('/check-bulk', async (request, response, next) => {
    try {
      const principal = await principalFor(auth, request)
      if (!principal) return response.status(401).json({ error: 'Unauthenticated' })
      if (!auth.accessControl) return response.status(404).json({ error: 'Access Control is not installed' })
      const { checks, organizationId } = request.body ?? {}
      if (!Array.isArray(checks)) return response.status(400).json({ error: 'checks must be an array' })
      response.json(await auth.accessControl.checkBulk(principal, checks, { organizationId }))
    } catch (error) { next(error) }
  })

  router.get('/organizations', async (request, response, next) => {
    try {
      const principal = await principalFor(auth, request)
      if (!principal) return response.status(401).json({ error: 'Unauthenticated' })
      if (!auth.organization) return response.status(404).json({ error: 'Organization is not installed' })
      response.json(await auth.organization.list(principal))
    } catch (error) { next(error) }
  })

  router.post('/organizations/switch', async (request, response, next) => {
    try {
      const principal = await principalFor(auth, request)
      if (!principal) return response.status(401).json({ error: 'Unauthenticated' })
      if (!auth.organization) return response.status(404).json({ error: 'Organization is not installed' })
      const { organizationId } = request.body ?? {}
      if (typeof organizationId !== 'string') return response.status(400).json({ error: 'organizationId is required' })
      response.json(await auth.organization.switch({ ...principal, organizationId }))
    } catch (error) { next(error) }
  })

  return router
}
