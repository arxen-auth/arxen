import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

for (const filename of ['index.mjs', 'index.cjs']) {
  const path = resolve(process.cwd(), 'dist', filename)
  const source = await readFile(path, 'utf8')
  if (!source.startsWith("'use client';")) await writeFile(path, `'use client';\n${source}`)
}
