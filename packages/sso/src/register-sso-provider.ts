import type { SsoDatabase } from './database'
import type { SsoProviderInput, SsoProviderRecord } from './types'

export async function registerSsoProvider(db: SsoDatabase, input: SsoProviderInput): Promise<SsoProviderRecord> {
  if (Boolean(input.oidcConfig) === Boolean(input.samlConfig)) throw new Error('An SSO provider requires exactly one of oidcConfig or samlConfig.')
  if (Boolean(input.defaultOrganizationId) !== Boolean(input.defaultAccessProfileId)) throw new Error('defaultOrganizationId and defaultAccessProfileId must be set together.')
  const row = await db.ssoProvider.upsert({
    where: { providerId: input.providerId },
    create: { providerId: input.providerId, issuer: input.issuer, domain: input.domain, oidcConfig: input.oidcConfig, samlConfig: input.samlConfig, userId: input.registeredByUserId, defaultOrganizationId: input.defaultOrganizationId, defaultAccessProfileId: input.defaultAccessProfileId },
    update: { issuer: input.issuer, domain: input.domain, oidcConfig: input.oidcConfig, samlConfig: input.samlConfig, defaultOrganizationId: input.defaultOrganizationId, defaultAccessProfileId: input.defaultAccessProfileId },
  })
  return { ...row, oidcConfig: row.oidcConfig ?? undefined, samlConfig: row.samlConfig ?? undefined }
}
