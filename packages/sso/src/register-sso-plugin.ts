import { readFileSync } from 'node:fs'
import { sso as betterAuthSso } from '@better-auth/sso'
import type { Contract, PluginDefinition } from '@arxen/core'
import { requireSsoDatabase, type SsoDatabase } from './database'
import { provisionSsoUser } from './provision-sso-user'
import { registerSsoProvider } from './register-sso-provider'
import type { SsoClient, SsoContract } from './types'

const schema = readFileSync(new URL('../prisma/sso.prisma', import.meta.url), 'utf8')
export function sso(): PluginDefinition<SsoContract, Record<string, Contract>, SsoClient, 'sso'> {
  let db: SsoDatabase | undefined
  const database = () => { if (!db) throw new Error('SSO plugin has not been initialized.'); return db }
  const extension = betterAuthSso({
    provisionUser: async (data: any) => provisionSsoUser(database(), { user: { id: data.user.id }, provider: { providerId: data.provider.providerId } }),
    provisionUserOnEveryLogin: true,
    saml: { enableInResponseToValidation: true, allowIdpInitiated: true },
  })
  return { name: 'sso', provides: {}, requires: ['identity'], optional: ['organization', 'accessControl'], schema: { prisma: schema }, identityPlugins: [extension], init: ({ database: authDatabase }) => { db = requireSsoDatabase(authDatabase) }, client: { sso: { providers: { register: (input) => registerSsoProvider(database(), input) } } } }
}
