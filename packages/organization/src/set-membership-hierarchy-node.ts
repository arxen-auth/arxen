import type { OrganizationDatabase } from './database'
import { HierarchyNodeCrossOrganizationError, HierarchyNodeNotFoundError, MembershipNotFoundError } from './errors'
import { toMembershipRecord } from './mapper'
import { reconcileNodeScopedAssignments, type NodeScopedAssignmentPort } from './reconcile-node-scoped-assignments'
import type { MembershipRecord, SetMembershipHierarchyNodeInput } from './types'

export async function setMembershipHierarchyNode(
  db: OrganizationDatabase,
  assignments: NodeScopedAssignmentPort | undefined,
  input: SetMembershipHierarchyNodeInput,
): Promise<MembershipRecord> {
  const membership = await db.membership.findFirst({ where: { userId: input.userId, organizationId: input.organizationId, status: 'ACTIVE' } })
  if (!membership) throw new MembershipNotFoundError(`user ${input.userId} has no active membership in organization ${input.organizationId}`)
  if (input.hierarchyNodeId) {
    const node = await db.hierarchyNode.findUnique({ where: { id: input.hierarchyNodeId } })
    if (!node) throw new HierarchyNodeNotFoundError(input.hierarchyNodeId)
    if (node.organizationId !== input.organizationId) throw new HierarchyNodeCrossOrganizationError(input.hierarchyNodeId)
  }
  const updated = await db.membership.update({ where: { id: membership.id }, data: { hierarchyNodeId: input.hierarchyNodeId } })
  await reconcileNodeScopedAssignments(db, assignments, input.userId, input.organizationId, input.hierarchyNodeId)
  return toMembershipRecord(updated)
}
