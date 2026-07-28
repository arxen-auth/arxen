import { readFile, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const docsRoot = resolve(root, 'apps/docs/content/sdk')

async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  return (await Promise.all(entries.map((entry) => entry.isDirectory() ? files(resolve(directory, entry.name)) : [resolve(directory, entry.name)]))).flat()
}

const declaration = async (packageName) => readFile(resolve(root, 'packages', packageName.replace('@arxen/', ''), 'dist/index.d.ts'), 'utf8')
const errors = []
for (const file of await files(docsRoot)) {
  const content = await readFile(file, 'utf8')
  for (const match of content.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"](@arxen\/[^'"]+)['"]/g)) {
    const exported = await declaration(match[2])
    for (const name of match[1].split(',').map((value) => value.trim().split(/\s+as\s+/)[0])) {
      if (!new RegExp(`export(?: declare)? (?:const|function|class|\\{[^}]*\\b${name}\\b)`).test(exported)) errors.push(`${file}: ${name} is not exported by ${match[2]}`)
    }
  }
}
if (errors.length) throw new Error(errors.join('\n'))
console.log('Documentation imports match built declarations.')
