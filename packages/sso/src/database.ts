export type SsoDatabase = {
  ssoProvider: { findUnique(args: any): Promise<any>; upsert(args: any): Promise<any> }
  membership: { upsert(args: any): Promise<any> }
  accessProfileAssignment: { upsert(args: any): Promise<any> }
}
export function requireSsoDatabase(database: unknown): SsoDatabase {
  const client = (database as { arxenPrismaClient?: unknown } | null)?.arxenPrismaClient
  if (!client) throw new Error('@arxen/sso requires prismaAdapter(prisma) from @arxen/adapter-prisma.')
  return client as SsoDatabase
}
