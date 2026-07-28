// Structural Prisma subset.  Keeping it local avoids a Prisma Client import
// before a consumer has generated their client from Arxen's schema fragment.
export type AccessControlDatabase = {
  accessProfileAssignment: { findMany(args: any): Promise<any[]>; upsert(args: any): Promise<any>; deleteMany(args: any): Promise<{ count: number }> }
  accessProfile: { create(args: any): Promise<any>; findFirst(args: any): Promise<any>; findMany(args: any): Promise<any[]>; delete(args: any): Promise<any> }
  profileGrant: { findMany(args: any): Promise<any[]>; count(args: any): Promise<number>; deleteMany(args: any): Promise<{ count: number }>; createMany(args: any): Promise<any> }
  action: { findMany(args: any): Promise<any[]>; upsert(args: any): Promise<any> }
  resource: {
    upsert(args: any): Promise<any>
    findFirst(args: any): Promise<any>
    findMany(args: any): Promise<any[]>
    update(args: any): Promise<any>
  }
  conditionSet: { create(args: any): Promise<any>; deleteMany(args: any): Promise<{ count: number }> }
  policy: { create(args: any): Promise<any>; findMany(args: any): Promise<any[]> }
  relationshipTie: { upsert(args: any): Promise<any>; deleteMany(args: any): Promise<{ count: number }>; findMany(args: any): Promise<any[]>; findUnique(args: any): Promise<any> }
}

export function requireAccessControlDatabase(database: unknown): AccessControlDatabase {
  const candidate = database as { arxenPrismaClient?: unknown } | null
  if (!candidate?.arxenPrismaClient) {
    throw new Error('@arxen/access-control requires prismaAdapter(prisma) from @arxen/adapter-prisma.')
  }
  return candidate.arxenPrismaClient as AccessControlDatabase
}
