import type { AccessControlPrincipal, OrganizationResolver } from '../types'

// Every principal has an organization for evaluation purposes.  When the
// optional Organization plugin is absent, its deterministic personal scope
// provides the same shape without reading another plugin's tables.
export async function resolveOrganizationId(
  principal: AccessControlPrincipal,
  organizationContract: OrganizationResolver | undefined,
  explicitOrganizationId?: string
): Promise<string> {
  if (explicitOrganizationId) return explicitOrganizationId
  if (!organizationContract) return `personal:${principal.userId}`
  return (await organizationContract.currentOrganization(principal)).id
}
