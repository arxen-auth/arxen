export class ResourceNotFoundError extends Error {
  constructor(reason: string) {
    super(`Resource not found: ${reason}`)
    this.name = 'ResourceNotFoundError'
  }
}

export class SchemaEntityInUseError extends Error {
  constructor(reason: string, public readonly grantCount: number) {
    super(`${reason} is still referenced by ${grantCount} Access Profile grant(s). Pass force: true to deprecate anyway.`)
    this.name = 'SchemaEntityInUseError'
  }
}

export class AccessProfileNotFoundError extends Error {
  constructor(reason: string) {
    super(`Access Profile not found: ${reason}`)
    this.name = 'AccessProfileNotFoundError'
  }
}

export class InvalidGrantError extends Error {
  constructor(reason: string) {
    super(`Invalid grant: ${reason}`)
    this.name = 'InvalidGrantError'
  }
}
export class ConditionSetNotFoundError extends Error { constructor(reason: string) { super(`Condition Set not found: ${reason}`); this.name = 'ConditionSetNotFoundError' } }
export class InvalidConditionError extends Error { constructor(reason: string) { super(`Invalid condition: ${reason}`); this.name = 'InvalidConditionError' } }
export class RelationshipTieNotFoundError extends Error { constructor(reason: string) { super(`Relationship Tie not found: ${reason}`); this.name = 'RelationshipTieNotFoundError' } }
