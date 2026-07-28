import { createAuth } from '@arxen/core'
import { organization } from './register-organization-plugin'

const disabled = await createAuth({ database: undefined, plugins: [] })
// @ts-expect-error Organization's SDK is absent unless the plugin is passed.
disabled.organization

const enabled = await createAuth({ database: undefined, plugins: [organization({ workspaces: true })] })
enabled.organization.create
enabled.contracts.organization?.listOrganizations({ userId: 'user_1' })
// @ts-expect-error Hierarchy's SDK is absent unless hierarchy: true is passed.
enabled.organization.hierarchy

const hierarchy = await createAuth({ database: undefined, plugins: [organization({ hierarchy: true })] })
hierarchy.organization.hierarchy.createNode
