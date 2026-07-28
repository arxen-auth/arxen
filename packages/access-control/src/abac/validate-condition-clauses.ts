import { InvalidConditionError } from '../errors'
import type { ConditionClause } from '../types'
export function validateConditionClauses(conditions: ConditionClause[]): void {
  for (const clause of conditions) {
    if (clause.type === 'comparison') {
      if (!clause.field || (clause.value === undefined) === (clause.valueRef === undefined)) throw new InvalidConditionError('a comparison clause needs a field and exactly one of value/valueRef')
    } else if (clause.type === 'relation') { if (!clause.relation) throw new InvalidConditionError('a relation clause needs a non-empty relation name') }
    else throw new InvalidConditionError('unknown clause type')
  }
}
