import type { OrganizationDatabase } from './database'
import {
  HierarchyNodeCrossOrganizationError,
  HierarchyNodeCycleError,
  HierarchyNodeNotEmptyError,
  HierarchyNodeNotFoundError,
  MembershipNotFoundError,
} from './errors'
import type { HierarchyNodeRecord, HierarchyPathEntry, OrganizationPrincipal } from './types'

export type CreateHierarchyNodeInput = { userId: string; organizationId: string; parentNodeId?: string | null; name: string; type: string }
export type RenameHierarchyNodeInput = { userId: string; nodeId: string; name: string }
export type MoveHierarchyNodeInput = { userId: string; nodeId: string; parentNodeId: string | null }

export function toHierarchyNodeRecord(row: any): HierarchyNodeRecord {
  return { id: row.id, organizationId: row.organizationId, parentNodeId: row.parentNodeId, name: row.name, type: row.type, createdAt: row.createdAt }
}

async function requireNodeInMemberOrganization(db: OrganizationDatabase, principal: OrganizationPrincipal, nodeId: string): Promise<any> {
  const node = await db.hierarchyNode.findUnique({ where: { id: nodeId } })
  if (!node) throw new HierarchyNodeNotFoundError(nodeId)
  const membership = await db.membership.findFirst({ where: { userId: principal.userId, organizationId: node.organizationId, status: 'ACTIVE' } })
  if (!membership) throw new MembershipNotFoundError(`user ${principal.userId} has no active membership in organization ${node.organizationId}`)
  return node
}

export async function getHierarchyNodePath(db: OrganizationDatabase, nodeId: string): Promise<HierarchyPathEntry[]> {
  const path: HierarchyPathEntry[] = []
  let currentId: string | null = nodeId
  while (currentId) {
    const row = await db.hierarchyNode.findUnique({ where: { id: currentId } })
    if (!row) throw new HierarchyNodeNotFoundError(`${currentId} while walking ancestor path`)
    path.unshift({ id: row.id, name: row.name, type: row.type })
    currentId = row.parentNodeId
  }
  return path
}

export async function createHierarchyNode(db: OrganizationDatabase, input: CreateHierarchyNodeInput): Promise<HierarchyNodeRecord> {
  const membership = await db.membership.findFirst({ where: { userId: input.userId, organizationId: input.organizationId, status: 'ACTIVE' } })
  if (!membership) throw new MembershipNotFoundError(`user ${input.userId} has no active membership in organization ${input.organizationId}`)
  if (input.parentNodeId) {
    const parent = await db.hierarchyNode.findUnique({ where: { id: input.parentNodeId } })
    if (!parent) throw new HierarchyNodeNotFoundError(`parent ${input.parentNodeId}`)
    if (parent.organizationId !== input.organizationId) throw new HierarchyNodeCrossOrganizationError(input.parentNodeId)
  }
  return toHierarchyNodeRecord(await db.hierarchyNode.create({ data: { organizationId: input.organizationId, parentNodeId: input.parentNodeId ?? null, name: input.name, type: input.type } }))
}

export async function renameHierarchyNode(db: OrganizationDatabase, input: RenameHierarchyNodeInput): Promise<HierarchyNodeRecord> {
  await requireNodeInMemberOrganization(db, input, input.nodeId)
  return toHierarchyNodeRecord(await db.hierarchyNode.update({ where: { id: input.nodeId }, data: { name: input.name } }))
}

export async function moveHierarchyNode(db: OrganizationDatabase, input: MoveHierarchyNodeInput): Promise<HierarchyNodeRecord> {
  const node = await requireNodeInMemberOrganization(db, input, input.nodeId)
  if (input.parentNodeId) {
    if (input.parentNodeId === input.nodeId) throw new HierarchyNodeCycleError('a node cannot be its own parent')
    const parent = await db.hierarchyNode.findUnique({ where: { id: input.parentNodeId } })
    if (!parent) throw new HierarchyNodeNotFoundError(`parent ${input.parentNodeId}`)
    if (parent.organizationId !== node.organizationId) throw new HierarchyNodeCrossOrganizationError(input.parentNodeId)
    const path = await getHierarchyNodePath(db, input.parentNodeId)
    if (path.some((entry) => entry.id === input.nodeId)) throw new HierarchyNodeCycleError(`node ${input.nodeId} cannot move under its descendant ${input.parentNodeId}`)
  }
  return toHierarchyNodeRecord(await db.hierarchyNode.update({ where: { id: input.nodeId }, data: { parentNodeId: input.parentNodeId } }))
}

export async function deleteHierarchyNode(db: OrganizationDatabase, principal: OrganizationPrincipal, nodeId: string): Promise<HierarchyNodeRecord> {
  await requireNodeInMemberOrganization(db, principal, nodeId)
  const [children, memberships] = await Promise.all([
    db.hierarchyNode.count({ where: { parentNodeId: nodeId } }),
    db.membership.count({ where: { hierarchyNodeId: nodeId, status: 'ACTIVE' } }),
  ])
  if (children) throw new HierarchyNodeNotEmptyError(`${nodeId} has ${children} child node(s)`)
  if (memberships) throw new HierarchyNodeNotEmptyError(`${nodeId} has ${memberships} active membership(s)`)
  return toHierarchyNodeRecord(await db.hierarchyNode.delete({ where: { id: nodeId } }))
}
