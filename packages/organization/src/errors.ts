export class MembershipNotFoundError extends Error {
  constructor(reason: string) { super(`No active membership: ${reason}`); this.name = 'MembershipNotFoundError' }
}
export class InvitationInvalidError extends Error {
  constructor(reason: string) { super(`Invitation invalid: ${reason}`); this.name = 'InvitationInvalidError' }
}
export class HierarchyNodeNotFoundError extends Error { constructor(reason: string) { super(`Hierarchy node not found: ${reason}`); this.name = 'HierarchyNodeNotFoundError' } }
export class HierarchyNodeNotEmptyError extends Error { constructor(reason: string) { super(`Hierarchy node is not empty: ${reason}`); this.name = 'HierarchyNodeNotEmptyError' } }
export class HierarchyNodeCrossOrganizationError extends Error { constructor(reason: string) { super(`Hierarchy node belongs to a different organization: ${reason}`); this.name = 'HierarchyNodeCrossOrganizationError' } }
export class HierarchyNodeCycleError extends Error { constructor(reason: string) { super(`Invalid hierarchy move: ${reason}`); this.name = 'HierarchyNodeCycleError' } }
