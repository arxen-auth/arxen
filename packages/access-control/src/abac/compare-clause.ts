import type { ComparisonClause } from '../types'
export function evaluateComparisonClause(clause: ComparisonClause, attributes: Record<string, unknown>, principal: { userId: string }): boolean {
  const left = attributes[clause.field]
  const right = clause.valueRef === 'principal.userId' ? principal.userId : clause.value
  if (right === undefined) return false
  if (clause.operator === 'eq') return left === right
  if (clause.operator === 'neq') return left !== right
  const a = Number(left), b = Number(right)
  if (Number.isNaN(a) || Number.isNaN(b)) return false
  return clause.operator === 'gt' ? a > b : clause.operator === 'gte' ? a >= b : clause.operator === 'lt' ? a < b : a <= b
}
