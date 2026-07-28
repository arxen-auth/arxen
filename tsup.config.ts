import { defineConfig } from 'tsup'

const packageName = process.cwd().split('/').at(-1)
const isClientPackage = packageName === 'react' || packageName === 'next'

export default defineConfig({
  entry: packageName === 'cli' ? ['src/index.ts', 'src/cli.ts'] : ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
  splitting: false,
  treeshake: true,
  outExtension({ format }) {
    return { js: format === 'esm' ? '.mjs' : '.cjs' }
  },
  banner: isClientPackage ? { js: "'use client';" } : undefined,
})
