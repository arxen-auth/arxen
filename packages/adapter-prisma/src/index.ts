import { prismaAdapter as betterAuthPrismaAdapter, type PrismaConfig } from '@better-auth/prisma-adapter'

export type PrismaAdapterOptions = Omit<PrismaConfig, 'provider'> & {
  /** Defaults to PostgreSQL, the database supported by Arxen's integration tests. */
  provider?: PrismaConfig['provider']
}

// Optional plugin packages need a deliberate way to use the consumer's
// Prisma client for their own tables. Keep this metadata on the adapter
// factory (which Better Auth still receives unchanged) instead of exposing
// Prisma from @arxen/core.
export const ARXEN_PRISMA_CLIENT = 'arxenPrismaClient' as const

export type PrismaBackedAdapter<TPrismaClient extends object> = ReturnType<typeof betterAuthPrismaAdapter> & {
  [ARXEN_PRISMA_CLIENT]: TPrismaClient
}

/**
 * Creates the Better Auth adapter factory consumed by `createAuth`.
 *
 * The return value deliberately remains Better Auth's create-adapter shape
 * instead of exposing Prisma operations as Arxen APIs. A future Drizzle
 * adapter can implement the same boundary without changing `@arxen/core`.
 */
// Do not import PrismaClient's generated type here: it only exists after a
// consumer has run `prisma generate`, while this adapter must itself remain
// installable before that step. Better Auth intentionally accepts the same
// structural client boundary; the generic preserves each consumer's client
// type at the call site.
export function prismaAdapter<TPrismaClient extends object>(prisma: TPrismaClient, options: PrismaAdapterOptions = {}) {
  const adapter = betterAuthPrismaAdapter(prisma, {
    provider: options.provider ?? 'postgresql',
    debugLogs: options.debugLogs,
    usePlural: options.usePlural,
    transaction: options.transaction,
  })
  return Object.assign(adapter, { [ARXEN_PRISMA_CLIENT]: prisma }) as PrismaBackedAdapter<TPrismaClient>
}
