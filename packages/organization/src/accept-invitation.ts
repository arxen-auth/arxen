import type { OrganizationDatabase } from './database'
import { InvitationInvalidError } from './errors'
import { toMembershipRecord } from './mapper'
import type { AcceptInvitationInput, MembershipRecord } from './types'
export async function acceptInvitation(db: OrganizationDatabase, input: AcceptInvitationInput): Promise<MembershipRecord> {
  const invitation = await db.invitation.findFirst({ where: { id: input.invitationId } })
  if (!invitation) throw new InvitationInvalidError(`invitation ${input.invitationId} not found`)
  if (invitation.status !== 'PENDING') throw new InvitationInvalidError(`invitation ${input.invitationId} is ${invitation.status.toLowerCase()}`)
  if (invitation.expiresAt.getTime() < Date.now()) {
    await db.invitation.update({ where: { id: invitation.id }, data: { status: 'EXPIRED' } })
    throw new InvitationInvalidError(`invitation ${input.invitationId} has expired`)
  }
  const membership = await db.membership.upsert({ where: { userId_organizationId: { userId: input.userId, organizationId: invitation.organizationId } }, create: { userId: input.userId, organizationId: invitation.organizationId, status: 'ACTIVE', hierarchyNodeId: invitation.hierarchyNodeId }, update: { status: 'ACTIVE' } })
  await db.invitation.update({ where: { id: invitation.id }, data: { status: 'ACCEPTED' } })
  return toMembershipRecord(membership)
}
