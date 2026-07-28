/**
 * Middleware composition helper. `createAuth()` enables Better Auth's
 * `nextCookies` plugin, which performs the actual session refresh when an
 * App Router request reaches the auth handler; this wrapper keeps a project's
 * existing middleware chain intact and makes that required setup explicit.
 */
export function withArxenSessionRefresh<T extends (request: Request, ...args: any[]) => Response | Promise<Response>>(middleware: T): T {
  return (async (request: Request, ...args: any[]) => middleware(request, ...args)) as T
}
