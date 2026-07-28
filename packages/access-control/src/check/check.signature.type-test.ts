// Public check() signature baseline. ABAC/ReBAC may only change evaluation
// internals; this assignment fails compilation if their additions alter the
// established Part A call shape.
import type { AccessControlDatabase } from '../database'
import type { AccessControlPrincipal, CheckOptions } from '../types'
import { check } from './check'

type CheckSignature = (
  database: AccessControlDatabase,
  principal: AccessControlPrincipal,
  action: string,
  resource: string,
  options?: CheckOptions
) => Promise<boolean>

const checkSignature: CheckSignature = check
void checkSignature
