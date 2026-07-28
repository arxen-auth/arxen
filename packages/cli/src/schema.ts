import { access, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

export const GENERATED_BLOCK_START = '// <arxen:generated>'
export const GENERATED_BLOCK_END = '// </arxen:generated>'

export class SchemaCollisionError extends Error {
  constructor(modelNames: string[]) {
    super(`Arxen cannot generate Prisma schema: model name collision with consumer schema: ${modelNames.join(', ')}.`)
    this.name = 'SchemaCollisionError'
  }
}

export class SchemaGenerationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SchemaGenerationError'
  }
}

export function modelNames(prisma: string): string[] {
  return [...prisma.matchAll(/^\s*model\s+([A-Za-z][A-Za-z0-9_]*)\s*\{/gm)].map((match) => match[1]!)
}

export function mergeSchema(existing: string, fragments: string[]): string {
  const start = existing.indexOf(GENERATED_BLOCK_START)
  const end = existing.indexOf(GENERATED_BLOCK_END)
  if ((start === -1) !== (end === -1) || (end !== -1 && end < start)) {
    throw new SchemaGenerationError(`Malformed Arxen-generated block; expected both ${GENERATED_BLOCK_START} and ${GENERATED_BLOCK_END}.`)
  }

  const handWritten = start === -1 ? existing : `${existing.slice(0, start)}${existing.slice(end + GENERATED_BLOCK_END.length)}`
  const generated = fragments.filter(Boolean).join('\n\n').trim()
  const pluginModels = modelNames(generated)
  const collisions = pluginModels.filter((name) => modelNames(handWritten).includes(name))
  if (collisions.length > 0) throw new SchemaCollisionError([...new Set(collisions)])

  const block = `${GENERATED_BLOCK_START}\n${generated}\n${GENERATED_BLOCK_END}`
  return `${handWritten.trimEnd()}\n\n${block}\n`
}

export async function readSchema(schemaPath: string): Promise<string> {
  try {
    return await readFile(schemaPath, 'utf8')
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new SchemaGenerationError(`Prisma schema not found at ${schemaPath}. Run \`arxen init\` or create it first.`)
    }
    throw error
  }
}

export async function writeGeneratedSchema(schemaPath: string, fragments: string[]): Promise<boolean> {
  const existing = await readSchema(schemaPath)
  const next = mergeSchema(existing, fragments)
  if (next === existing) return false
  await writeFile(schemaPath, next)
  return true
}

export async function exists(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

export function projectPath(root: string, path: string): string {
  return resolve(root, path)
}

export function defaultSchemaPath(root: string): string {
  return resolve(root, 'prisma/schema.prisma')
}

export function authModulePath(root: string): string {
  return resolve(root, 'lib/auth.ts')
}

export function parentDirectory(path: string): string {
  return dirname(path)
}
