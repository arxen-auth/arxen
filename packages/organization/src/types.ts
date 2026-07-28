import type { Contract } from '@arxen/core'

export type OrganizationType = 'personal' | 'workspace' | (string & {})
export type OrganizationPrincipal = { userId: string }
export type OrganizationRecord = { id: string; name: string; type: OrganizationType; settings: Record<string, unknown>; createdAt: Date }
export type HierarchyPathEntry = { id: string; name: string; type: string }
export type OrganizationWithHierarchyPath = OrganizationRecord & { hierarchyPath?: HierarchyPathEntry[] }
export type HierarchyNodeRecord = { id: string; organizationId: string; parentNodeId: string | null; name: string; type: string; createdAt: Date }
export type MembershipStatus = 'INVITED' | 'ACTIVE' | 'SUSPENDED' | 'REMOVED'
export type MembershipRecord = { id: string; userId: string; organizationId: string; hierarchyNodeId: string | null; status: MembershipStatus; createdAt: Date }
export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED'
export type InvitationRecord = { id: string; organizationId: string; email: string; invitedByUserId: string; hierarchyNodeId: string | null; accessProfileIds: string[]; token: string; expiresAt: Date; status: InvitationStatus; createdAt: Date }

export type CreateOrganizationInput = { userId: string; name: string; settings?: Record<string, unknown> }
export type InviteMemberInput = { userId: string; organizationId: string; email: string }
export type AcceptInvitationInput = { userId: string; invitationId: string }
export type SwitchOrganizationInput = { userId: string; organizationId: string }
export type SetMembershipHierarchyNodeInput = { userId: string; organizationId: string; hierarchyNodeId: string | null }

export type OrganizationContract = Contract & {
  currentOrganization: (principal: OrganizationPrincipal) => Promise<OrganizationWithHierarchyPath>
  listOrganizations: (principal: OrganizationPrincipal) => Promise<OrganizationRecord[]>
  switchOrganization: (principal: OrganizationPrincipal, organizationId: string) => Promise<OrganizationWithHierarchyPath>
}

type OrganizationClientBase = {
  create: (input: CreateOrganizationInput) => Promise<OrganizationRecord>
  invite: (input: InviteMemberInput) => Promise<InvitationRecord>
  accept: (input: AcceptInvitationInput) => Promise<MembershipRecord>
  switch: (input: SwitchOrganizationInput) => Promise<OrganizationWithHierarchyPath>
  list: (input: OrganizationPrincipal) => Promise<OrganizationRecord[]>
}
type HierarchyClient = {
  hierarchy: {
    createNode: (input: import('./hierarchy').CreateHierarchyNodeInput) => Promise<HierarchyNodeRecord>
    renameNode: (input: import('./hierarchy').RenameHierarchyNodeInput) => Promise<HierarchyNodeRecord>
    moveNode: (input: import('./hierarchy').MoveHierarchyNodeInput) => Promise<HierarchyNodeRecord>
    deleteNode: (input: { userId: string; nodeId: string }) => Promise<HierarchyNodeRecord>
    setMembershipNode: (input: SetMembershipHierarchyNodeInput) => Promise<MembershipRecord>
  }
}
export type OrganizationClient<HierarchyEnabled extends boolean = boolean> = {
  organization: OrganizationClientBase & (HierarchyEnabled extends true ? HierarchyClient : {})
}
