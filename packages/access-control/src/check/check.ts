import type { AccessControlDatabase } from '../database'
import type { AccessControlPrincipal, CheckOptions } from '../types'
import { evaluateAccess } from './evaluate-access'

export async function check(
  db: AccessControlDatabase,
  principal: AccessControlPrincipal,
  action: string,
  resource: string,
  options?: CheckOptions
): Promise<boolean> {
  return (await evaluateAccess(db, principal, action, resource, options)).allow
}

export const can = check
