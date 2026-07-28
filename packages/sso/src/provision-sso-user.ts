import type { SsoDatabase } from './database'

/** Idempotent by the database's Membership and Assignment unique indexes. */
export async function provisionSsoUser(db: SsoDatabase, data: { user: { id: string }; provider: { providerId: string } }): Promise<void> {
  const provider = await db.ssoProvider.findUnique({ where: { providerId: data.provider.providerId } })
  if (!provider?.defaultOrganizationId || !provider.defaultAccessProfileId) return
  // Prisma upsert is a read-then-write on providers which cannot express a
  // native compound upsert. Two IdP callbacks can therefore both reach the
  // insert. Treat that unique race as the successful convergence it is and
  // retry once through the update path.
  const converge = async (operation: () => Promise<unknown>) => {
    try { await operation() } catch (error: any) {
      if (error?.code !== 'P2002') throw error
      await operation()
    }
  }
  await converge(() => db.membership.upsert({ where: { userId_organizationId: { userId: data.user.id, organizationId: provider.defaultOrganizationId } }, create: { userId: data.user.id, organizationId: provider.defaultOrganizationId, status: 'ACTIVE' }, update: { status: 'ACTIVE' } }))
  await converge(() => db.accessProfileAssignment.upsert({ where: { accessProfileId_userId_organizationId: { accessProfileId: provider.defaultAccessProfileId, userId: data.user.id, organizationId: provider.defaultOrganizationId } }, create: { accessProfileId: provider.defaultAccessProfileId, userId: data.user.id, organizationId: provider.defaultOrganizationId }, update: {} }))
}
