import type { OrganizationDatabase } from './database'
import { getHierarchyNodePath } from './hierarchy'

/** Public Access Control client subset, injected after the Manifest resolves.
 * Organization never imports Access Control; this is the Contract-only
 * boundary used by the hierarchy orchestration layer. */
export type NodeScopedAssignmentPort = {
  listByPrincipal(userId: string, organizationId: string): Promise<Array<{ accessProfileId: string; scopeHierarchyNodeId: string | null }>>
  unassign(input: { accessProfileId: string; userId: string; organizationId: string }): Promise<void>
}

export async function reconcileNodeScopedAssignments(
  db: OrganizationDatabase,
  assignments: NodeScopedAssignmentPort | undefined,
  userId: string,
  organizationId: string,
  hierarchyNodeId: string | null,
): Promise<void> {
  if (!assignments) return
  const scoped = (await assignments.listByPrincipal(userId, organizationId)).filter((assignment) => assignment.scopeHierarchyNodeId)
  if (!scoped.length) return
  const path = hierarchyNodeId ? new Set((await getHierarchyNodePath(db, hierarchyNodeId)).map((node) => node.id)) : new Set<string>()
  await Promise.all(scoped.filter((assignment) => !path.has(assignment.scopeHierarchyNodeId!)).map((assignment) =>
    assignments.unassign({ accessProfileId: assignment.accessProfileId, userId, organizationId }),
  ))
}
