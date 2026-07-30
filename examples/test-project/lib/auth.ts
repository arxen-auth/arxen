import { createPrismaClient } from './prisma-client'
import { prismaAdapter } from '@arxen/adapter-prisma'
import { createAuth } from '@arxen/core'
import { organization } from '@arxen/organization'
import { accessControl } from '@arxen/access-control'
import { governance } from '@arxen/governance'
import { sso } from '@arxen/sso'
import { scim } from '@arxen/scim'

const prisma = createPrismaClient()

export const auth = createAuth({
  database: prismaAdapter(prisma),
  plugins: [organization({ workspaces: true, hierarchy: true }), accessControl(), governance(), sso(), scim({ bearerToken: 'test-scim-token' })],
})
