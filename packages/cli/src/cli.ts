import { execFile } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { basename, dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import type { PluginDefinition } from '@arxen/core'
import type { DefinedSchema } from '@arxen/access-control'
import { startStudio } from '@arxen/studio'
import { authModulePath, defaultSchemaPath, exists, parentDirectory, writeGeneratedSchema } from './schema'

const execFileAsync = promisify(execFile)
const require = createRequire(import.meta.url)
type AuthWithPlugins = { plugins?: PluginDefinition[] } | Promise<{ plugins?: PluginDefinition[] }>
type AccessControlAuth = {
  accessControl?: {
    resources: { register(input: { name: string; description?: string }): Promise<{ id: string }> ; registerAction(input: { resourceId: string; name: string }): Promise<unknown> }
    schema: { pull(): Promise<DefinedSchema> }
  }
}

async function loadAuth(root: string): Promise<{ plugins?: PluginDefinition[] }> {
  const modulePath = authModulePath(root)
  if (!(await exists(modulePath))) throw new Error('Auth module not found at ' + modulePath + '. Run arxen init first.')
  const loaded = await import(pathToFileURL(modulePath).href + '?arxen=' + Date.now())
  const candidate: AuthWithPlugins | undefined = loaded.auth ?? loaded.default
  if (!candidate) throw new Error(modulePath + ' must export auth (the result of createAuth()) or a default auth instance.')
  return await candidate
}

async function loadAccessControlAuth(root: string): Promise<AccessControlAuth> {
  const auth = await loadAuth(root) as AccessControlAuth
  if (!auth.accessControl) throw new Error('Access Control is not configured in lib/auth.ts.')
  return auth
}

async function loadDefinedSchema(root: string): Promise<DefinedSchema> {
  const schemaPath = resolve(root, 'arxen.schema.ts')
  if (!(await exists(schemaPath))) throw new Error('Arxen schema not found at ' + schemaPath + '. Run arxen init first.')
  const loaded = await import(pathToFileURL(schemaPath).href + '?arxen=' + Date.now())
  const schema = loaded.schema ?? loaded.default
  if (!schema || !Array.isArray(schema.resources)) throw new Error(schemaPath + ' must export `schema` (or a default) created with defineSchema(...).')
  return schema as DefinedSchema
}

async function identitySchema(): Promise<string> {
  const coreEntry = require.resolve('@arxen/core')
  return readFile(resolve(dirname(coreEntry), '../prisma/identity.prisma'), 'utf8')
}

async function generate(root: string): Promise<void> {
  // Identity is always installed. Generating its first schema must not
  // require a generated Prisma client: that would make a fresh project
  // circular (`prisma generate` needs the schema this command creates).
  const fragments: string[] = [await identitySchema()]
  try {
    const auth = await loadAuth(root)
    for (const plugin of auth.plugins ?? []) {
      if (plugin.name !== 'identity' && plugin.schema?.prisma) fragments.push(plugin.schema.prisma)
    }
  } catch (error: unknown) {
    // @prisma/client intentionally has no PrismaClient export until the
    // initial schema is generated. This is expected only on a fresh Arxen
    // project, which has no optional plugins yet.
    if (!(error instanceof Error) || !error.message.includes('does not provide an export named')) throw error
    console.warn('[@arxen/cli] Generated Identity schema before Prisma Client exists; optional plugin schemas will be resolved on the next run.')
  }
  const changed = await writeGeneratedSchema(defaultSchemaPath(root), fragments)
  console.log(changed ? 'Generated ' + basename(defaultSchemaPath(root)) + '.' : 'Prisma schema is already up to date.')
}

async function init(root: string): Promise<void> {
  const authPath = authModulePath(root)
  const schemaPath = defaultSchemaPath(root)
  if ((await exists(authPath)) || (await exists(schemaPath))) {
    throw new Error('Refusing to overwrite existing lib/auth.ts or prisma/schema.prisma. Run arxen generate instead.')
  }
  await mkdir(parentDirectory(authPath), { recursive: true })
  await mkdir(parentDirectory(schemaPath), { recursive: true })
  await writeFile(authPath, [
    "import { PrismaClient } from '@prisma/client'",
    "import { prismaAdapter } from '@arxen/adapter-prisma'",
    "import { createAuth } from '@arxen/core'",
    '',
    'const prisma = new PrismaClient()',
    '',
    'export const auth = createAuth({',
    '  database: prismaAdapter(prisma),',
    '  plugins: [],',
    '})',
    '',
  ].join('\n'))
  await writeFile(schemaPath, [
    'generator client {',
    '  provider = "prisma-client-js"',
    '}',
    '',
    'datasource db {',
    '  provider = "postgresql"',
    '  url      = env("DATABASE_URL")',
    '}',
    '',
  ].join('\n'))
  await writeFile(resolve(root, 'arxen.schema.ts'), '// Define Access Control resources here once @arxen/access-control is installed.\nexport {}\n')
  console.log('Created lib/auth.ts, prisma/schema.prisma, and arxen.schema.ts.\nNext: arxen generate && arxen migrate')
}

async function migrate(root: string, deploy: boolean): Promise<void> {
  // Prisma's `migrate dev` prompts for a migration name when stdin is not
  // interactive. Give Arxen's schema migrations a stable default so the
  // documented one-command quickstart also works in CI fixtures.
  const args = deploy ? ['migrate', 'deploy'] : ['migrate', 'dev', '--name', 'arxen']
  await execFileAsync('pnpm', ['exec', 'prisma', ...args, '--schema', defaultSchemaPath(root)], { cwd: root })
}

async function pushSchema(root: string): Promise<void> {
  const [auth, schema] = await Promise.all([loadAccessControlAuth(root), loadDefinedSchema(root)])
  const client = auth.accessControl!
  for (const definition of schema.resources) {
    const resource = await client.resources.register({ name: definition.name, description: definition.description })
    for (const name of definition.actions) await client.resources.registerAction({ resourceId: resource.id, name })
  }
  console.log('Access Control schema is up to date.')
}

async function pullSchema(root: string): Promise<void> {
  const auth = await loadAccessControlAuth(root)
  console.log(JSON.stringify(await auth.accessControl!.schema.pull(), null, 2))
}

async function studio(root: string, args: string[]): Promise<void> {
  let host = '127.0.0.1'
  let allowRemote = false
  let port = 4741
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index]
    if (arg === '--allow-remote') allowRemote = true
    else if (arg === '--host' && args[index + 1]) host = args[++index]!
    else if (arg === '--port' && /^\d+$/.test(args[index + 1] ?? '')) port = Number(args[++index]!)
    else throw new Error('Usage: arxen studio [--port <number>] [--host <host> --allow-remote]')
  }
  if (host !== '127.0.0.1' && host !== 'localhost' && !allowRemote) {
    throw new Error('Refusing to bind outside localhost without --allow-remote.')
  }
  if (allowRemote && host !== '127.0.0.1' && host !== 'localhost') console.warn('[@arxen/studio] Warning: Studio is exposed on ' + host + '. Anyone who can reach it can administer this project.')
  const auth = await loadAuth(root)
  const instance = await startStudio(auth as any, { host, port })
  console.log('Arxen Studio running at http://' + (host === '0.0.0.0' ? 'localhost' : host) + ':' + instance.port)
}

export async function runCli(argv: string[], root = process.cwd()): Promise<void> {
  const [command, ...args] = argv
  switch (command) {
    case 'init':
      if (args.length) throw new Error('Usage: arxen init')
      return init(root)
    case 'generate':
      if (args.length) throw new Error('Usage: arxen generate')
      return generate(root)
    case 'migrate':
      if (args.length > 1 || (args[0] && args[0] !== '--deploy')) throw new Error('Usage: arxen migrate [--deploy]')
      return migrate(root, args[0] === '--deploy')
    case 'studio':
      return studio(root, args)
    case 'schema':
      if (args.length !== 1 || !['push', 'pull'].includes(args[0]!)) throw new Error('Usage: arxen schema <push|pull>')
      return args[0]! === 'push' ? pushSchema(root) : pullSchema(root)
    default:
      console.error('Usage: arxen init | generate | migrate [--deploy] | schema <push|pull> | studio [--port <number>] [--host <host> --allow-remote]')
      process.exitCode = 1
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli(process.argv.slice(2)).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
}
