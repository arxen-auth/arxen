import type { Contract } from '@arxen/core'
import type { Router } from 'express'
export type ScimUserInput = { externalId: string; userName: string; email: string; name?: string; active: boolean }
export type ScimUserRecord = { id: string; externalId: string | null; userName: string; email: string; name: string | null; active: boolean }
export type ScimGroupInput = { externalId: string; displayName: string; memberUserIds: string[] }
export type ScimGroupMappingInput = { groupDisplayName: string; targetHierarchyNodeId?: string | null; targetAccessProfileId?: string | null }
export type ScimGroupMappingRecord = ScimGroupMappingInput & { id: string; targetHierarchyNodeId: string | null; targetAccessProfileId: string | null }
export type ScimOptions = { bearerToken: string }
export type ScimContract = Contract
export type ScimClient = { scim: { router: Router; users: { list(filterEmail?: string): Promise<ScimUserRecord[]>; get(userId: string): Promise<ScimUserRecord>; upsert(input: ScimUserInput): Promise<ScimUserRecord>; deactivate(userId: string): Promise<void> }; groups: { listMappings(): Promise<ScimGroupMappingRecord[]>; setMapping(input: ScimGroupMappingInput): Promise<ScimGroupMappingRecord>; sync(input: ScimGroupInput): Promise<void> } } }
