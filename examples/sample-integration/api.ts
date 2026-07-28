import express from 'express'
import { PrismaClient } from '@prisma/client'
import { prismaAdapter } from '@arxen/adapter-prisma'
import { createAuth, createLocalApiRouter } from '@arxen/core'
import { organization } from '@arxen/organization'
import { accessControl } from '@arxen/access-control'

const prisma = new PrismaClient()
const auth = await createAuth({ database: prismaAdapter(prisma), plugins: [organization({ workspaces: true }), accessControl()] })
const app = express()
app.use(express.json())
app.all('/api/auth/*splat', (request, response) => auth.handler(request, response))
app.use('/api/arxen', createLocalApiRouter(auth))
app.listen(3001, '127.0.0.1', () => console.log('Arxen API: http://127.0.0.1:3001'))
