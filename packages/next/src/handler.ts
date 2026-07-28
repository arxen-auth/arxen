import type { Auth } from '@arxen/core'

/** Route-handler adapter for `app/api/auth/[...all]/route.ts`. */
export function toNextJsHandler(auth: Pick<Auth, 'nextHandler'>) {
  const handler = (request: Request) => auth.nextHandler(request)
  return { GET: handler, POST: handler, PUT: handler, PATCH: handler, DELETE: handler }
}
