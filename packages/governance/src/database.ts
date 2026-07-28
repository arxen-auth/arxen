export type GovernanceDatabase = {
  auditLogEntry: { create(args: any): Promise<any>; findMany(args: any): Promise<any[]> }
  featureFlag: { upsert(args: any): Promise<any>; findUnique(args: any): Promise<any> }
  webhookSubscription: { create(args: any): Promise<any>; findMany(args: any): Promise<any[]>; delete(args: any): Promise<any>; update(args: any): Promise<any> }
}
export function requireGovernanceDatabase(database: unknown): GovernanceDatabase {
  const candidate = database as { arxenPrismaClient?: unknown } | null
  if (!candidate?.arxenPrismaClient) throw new Error('@arxen/governance requires prismaAdapter(prisma) from @arxen/adapter-prisma.')
  return candidate.arxenPrismaClient as GovernanceDatabase
}
