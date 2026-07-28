import type { ResourceRecord } from '../types'

export function toResourceRecord(row: any): ResourceRecord {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    deprecatedAt: row.deprecatedAt,
    createdAt: row.createdAt,
    attributeLookupUrl: row.attributeLookupUrl ?? null,
    attributeLookupSecret: row.attributeLookupSecret ?? null,
  }
}
