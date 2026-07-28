// Minimal structural subset used by this phase. It intentionally avoids an
// @prisma/client import, so this package remains installable before a
// consumer has generated Prisma Client.
export type OrganizationDatabase = {
  organization: { create(args: any): Promise<any> }
  membership: { findFirst(args: any): Promise<any>; findMany(args: any): Promise<any[]>; create(args: any): Promise<any>; upsert(args: any): Promise<any>; update(args: any): Promise<any>; count(args: any): Promise<number> }
  invitation: { create(args: any): Promise<any>; findFirst(args: any): Promise<any>; update(args: any): Promise<any> }
  hierarchyNode: { create(args: any): Promise<any>; findFirst(args: any): Promise<any>; findUnique(args: any): Promise<any>; findMany(args: any): Promise<any[]>; update(args: any): Promise<any>; delete(args: any): Promise<any>; count(args: any): Promise<number> }
}

export function requireOrganizationDatabase(database: unknown): OrganizationDatabase {
  const candidate = database as { arxenPrismaClient?: unknown } | null
  if (!candidate?.arxenPrismaClient) {
    throw new Error('@arxen/organization requires prismaAdapter(prisma) from @arxen/adapter-prisma.')
  }
  return candidate.arxenPrismaClient as OrganizationDatabase
}
