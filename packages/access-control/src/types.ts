import type { Contract } from '@arxen/core'

// This is deliberately structural rather than an import from
// @arxen/organization: optional plugins communicate only through contracts.
export type OrganizationResolver = {
  currentOrganization: (principal: { userId: string }) => Promise<{ id: string }>
}

export type AccessControlPrincipal = { userId: string }

export type ResourceRecord = {
  id: string
  name: string
  description: string | null
  deprecatedAt: Date | null
  createdAt: Date
  attributeLookupUrl?: string | null
  attributeLookupSecret?: string | null
}

export type ActionRecord = { id: string; resourceId: string; name: string; deprecatedAt: Date | null; createdAt: Date }
export type AccessProfileRecord = { id: string; organizationId: string | null; name: string; description: string | null; isSystemDefined: boolean; createdBy: string | null; createdAt: Date }
export type ProfileGrantRecord = { id: string; accessProfileId: string; resourceId: string; actionIds: string[] }
export type AccessProfileAssignmentRecord = { id: string; accessProfileId: string; userId: string; organizationId: string; scopeHierarchyNodeId: string | null; assignedAt: Date; assignedBy: string | null }
export type GrantInput = { resourceId: string; actionIds: string[] }
export type ComparisonOperator = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte'
export type ComparisonClause = { type: 'comparison'; field: string; operator: ComparisonOperator; value?: string | number | boolean; valueRef?: 'principal.userId' }
export type RelationClause = { type: 'relation'; relation: string }
export type ConditionClause = ComparisonClause | RelationClause
export type ConditionSetRecord = { id: string; name: string; conditions: ConditionClause[]; createdAt: Date }
export type PolicyRecord = { id: string; accessProfileId: string | null; resourceId: string | null; actionId: string | null; conditionSetId: string | null; createdAt: Date }
export type RelationshipTieRecord = { id: string; subjectUserId: string; relation: string; resourceInstanceId: string; createdAt: Date }

export type CheckOptions = {
  organizationId?: string
  resourceId?: string
  skipCache?: boolean
  organizationContract?: OrganizationResolver
}

export type CheckDecision = {
  allow: boolean
  organizationId: string
  matchedAccessProfileId?: string
}

export type BulkCheckInput = { action: string; resource: string; resourceId?: string }
export type BulkCheckResult = BulkCheckInput & { allow: boolean }

export type AccessControlContract = Contract & {
  check: (principal: AccessControlPrincipal, action: string, resource: string, options?: CheckOptions) => Promise<boolean>
}
