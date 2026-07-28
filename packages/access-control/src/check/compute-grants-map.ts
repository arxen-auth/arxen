import type { AccessControlDatabase } from '../database'

export type GrantsMap = Record<string, Record<string, string>>

// Evaluation flow steps 3–5: assignments -> profiles -> grants.  Resources
// and actions marked deprecated are deliberately omitted, closing old grants
// without deleting any historical rows.
export async function computeGrantsMap(
  db: AccessControlDatabase,
  organizationId: string,
  userId: string
): Promise<GrantsMap> {
  const assignments = await db.accessProfileAssignment.findMany({
    where: { userId, organizationId },
    select: { accessProfileId: true },
  })
  if (assignments.length === 0) return {}

  const grants = await db.profileGrant.findMany({
    where: { accessProfileId: { in: assignments.map((assignment) => assignment.accessProfileId) } },
    include: { resource: { select: { name: true, deprecatedAt: true } } },
  })
  if (grants.length === 0) return {}

  const resourceIds = [...new Set(grants.map((grant) => grant.resourceId))]
  const actions = await db.action.findMany({
    where: { resourceId: { in: resourceIds }, deprecatedAt: null },
    select: { id: true, name: true },
  })
  const actionNameById = new Map(actions.map((action) => [action.id, action.name]))
  const grantsMap: GrantsMap = {}

  for (const grant of grants) {
    if (grant.resource.deprecatedAt) continue
    const actionsForResource = (grantsMap[grant.resource.name] ??= {})
    for (const actionId of grant.actionIds) {
      const actionName = actionNameById.get(actionId)
      if (actionName) actionsForResource[actionName] ??= grant.accessProfileId
    }
  }
  return grantsMap
}
