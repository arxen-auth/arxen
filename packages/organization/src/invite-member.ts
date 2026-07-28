import { randomBytes } from 'node:crypto'
import type { OrganizationDatabase } from './database'
import { MembershipNotFoundError } from './errors'
import { toInvitationRecord } from './mapper'
import type { InvitationRecord, InviteMemberInput } from './types'
const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000
export async function inviteMember(db: OrganizationDatabase, input: InviteMemberInput): Promise<InvitationRecord> {
  const membership = await db.membership.findFirst({ where: { userId: input.userId, organizationId: input.organizationId, status: 'ACTIVE' } })
  if (!membership) throw new MembershipNotFoundError(`user ${input.userId} has no active membership in organization ${input.organizationId}`)
  const invitation = await db.invitation.create({ data: { organizationId: input.organizationId, email: input.email, invitedByUserId: input.userId, token: randomBytes(32).toString('hex'), expiresAt: new Date(Date.now() + INVITATION_TTL_MS) } })
  return toInvitationRecord(invitation)
}
