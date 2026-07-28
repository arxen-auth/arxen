import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const exec = promisify(execFile)
const root = resolve(import.meta.dirname, '..')
const packages = ['core', 'adapter-prisma', 'access-control', 'organization', 'governance', 'sso', 'scim', 'react', 'next', 'studio', 'cli']

for (const name of packages) {
  const directory = resolve(root, 'packages', name)
  const destination = await mkdtemp(join(tmpdir(), `arxen-${name}-`))
  try {
    // `pnpm pack` is deliberately run from each package: this catches files,
    // exports, and bin regressions before a Changesets release reaches npm.
    await exec('pnpm', ['pack', '--pack-destination', destination], { cwd: directory, env: { ...process.env, COREPACK_ENABLE_STRICT: '0' } })
    console.log(`Packed @arxen/${name} in an isolated directory.`)
  } finally {
    await rm(destination, { recursive: true, force: true })
  }
}
