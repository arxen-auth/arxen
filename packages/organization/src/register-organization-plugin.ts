import type { Contract, PluginDefinition } from '@arxen/core'
import { readFileSync } from 'node:fs'
import { acceptInvitation } from './accept-invitation'
import { createWorkspaceOrganization } from './create-workspace-organization'
import { requireOrganizationDatabase, type OrganizationDatabase } from './database'
import { inviteMember } from './invite-member'
import { listOrganizations } from './list-organizations'
import { switchOrganization } from './switch-organization'
import { currentOrganization } from './current-organization'
import { createHierarchyNode, deleteHierarchyNode, moveHierarchyNode, renameHierarchyNode } from './hierarchy'
import { setMembershipHierarchyNode } from './set-membership-hierarchy-node'
import type { NodeScopedAssignmentPort } from './reconcile-node-scoped-assignments'
import type { OrganizationClient, OrganizationContract } from './types'

const organizationSchema = readFileSync(new URL('../prisma/organization.prisma', import.meta.url), 'utf8')

export type OrganizationOptions = { workspaces?: boolean; hierarchy?: boolean }

export function organization(options: OrganizationOptions & { hierarchy: true }): PluginDefinition<OrganizationContract, Record<string, Contract>, OrganizationClient<true>, 'organization'>
export function organization(options?: OrganizationOptions): PluginDefinition<OrganizationContract, Record<string, Contract>, OrganizationClient<false>, 'organization'>
export function organization(options: OrganizationOptions = {}): PluginDefinition<OrganizationContract, Record<string, Contract>, OrganizationClient<boolean>, 'organization'> {
  let db: OrganizationDatabase | undefined
  let assignments: NodeScopedAssignmentPort | undefined
  const database = () => {
    if (!db) throw new Error('Organization plugin has not been initialized.')
    return db
  }
  const contract: OrganizationContract = {
    currentOrganization: (principal) => currentOrganization(database(), principal),
    listOrganizations: (principal) => listOrganizations(database(), principal),
    switchOrganization: (principal, organizationId) => switchOrganization(database(), principal, organizationId),
  }
  return {
    name: 'organization',
    provides: contract,
    requires: ['identity'],
    schema: { prisma: organizationSchema },
    init: ({ database: authDatabase }) => { db = requireOrganizationDatabase(authDatabase) },
    bind: ({ clients }) => {
      const accessControl = clients.accessControl as { accessControl?: { assignments?: NodeScopedAssignmentPort } } | undefined
      assignments = accessControl?.accessControl?.assignments
    },
    client: { organization: {
      create: (input) => {
        if (!options.workspaces) throw new Error('Workspace Organizations are disabled. Pass organization({ workspaces: true }) to enable them.')
        return createWorkspaceOrganization(database(), input)
      },
      invite: (input) => inviteMember(database(), input),
      accept: (input) => acceptInvitation(database(), input),
      switch: (input) => switchOrganization(database(), { userId: input.userId }, input.organizationId),
      list: (principal) => listOrganizations(database(), principal),
      hierarchy: {
        createNode: (input) => { if (!options.hierarchy) throw new Error('Hierarchy is disabled. Pass organization({ hierarchy: true }) to enable it.'); return createHierarchyNode(database(), input) },
        renameNode: (input) => { if (!options.hierarchy) throw new Error('Hierarchy is disabled.'); return renameHierarchyNode(database(), input) },
        moveNode: (input) => { if (!options.hierarchy) throw new Error('Hierarchy is disabled.'); return moveHierarchyNode(database(), input) },
        deleteNode: (input) => { if (!options.hierarchy) throw new Error('Hierarchy is disabled.'); return deleteHierarchyNode(database(), { userId: input.userId }, input.nodeId) },
        setMembershipNode: (input) => { if (!options.hierarchy) throw new Error('Hierarchy is disabled.'); return setMembershipHierarchyNode(database(), assignments, input) },
      },
    } },
  } as PluginDefinition<OrganizationContract, Record<string, Contract>, OrganizationClient<boolean>, 'organization'>
}
