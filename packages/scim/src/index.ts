export { scim } from './register-scim-plugin'
export { listScimUsers, getScimUser, upsertScimUser, deactivateScimUser, listScimGroupMappings, setScimGroupMapping, syncScimGroup, ScimUserNotFoundError, ScimGroupMappingInvalidError } from './service'
export type { ScimOptions, ScimClient, ScimContract, ScimUserInput, ScimUserRecord, ScimGroupInput, ScimGroupMappingInput, ScimGroupMappingRecord } from './types'
