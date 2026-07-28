import type { Contract } from '@arxen/core'

export type SsoProviderInput = {
  providerId: string; issuer: string; domain: string; oidcConfig?: Record<string, unknown>; samlConfig?: Record<string, unknown>
  registeredByUserId: string; defaultOrganizationId?: string | null; defaultAccessProfileId?: string | null
}
export type SsoProviderRecord = Omit<SsoProviderInput, 'registeredByUserId'> & { id: string; userId: string; defaultOrganizationId: string | null; defaultAccessProfileId: string | null }
export type SsoContract = Contract
export type SsoClient = { sso: { providers: { register(input: SsoProviderInput): Promise<SsoProviderRecord> } } }
