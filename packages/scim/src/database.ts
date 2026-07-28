export type ScimDatabase = {
  user: { findMany(args: any): Promise<any[]>; findUnique(args: any): Promise<any>; findFirst(args: any): Promise<any>; create(args: any): Promise<any>; update(args: any): Promise<any> }
  scimGroupMapping: { findMany(args: any): Promise<any[]>; findUnique(args: any): Promise<any>; upsert(args: any): Promise<any> }
  hierarchyNode: { findUnique(args: any): Promise<any> }
  accessProfile: { findFirst(args: any): Promise<any> }
  membership: { upsert(args: any): Promise<any> }
  accessProfileAssignment: { upsert(args: any): Promise<any> }
}
export function requireScimDatabase(database: unknown): ScimDatabase { const client = (database as { arxenPrismaClient?: unknown } | null)?.arxenPrismaClient; if (!client) throw new Error('@arxen/scim requires prismaAdapter(prisma) from @arxen/adapter-prisma.'); return client as ScimDatabase }
