import { readFileSync, readdirSync } from 'node:fs'

const required = ['description', 'license', 'repository', 'homepage', 'bugs', 'author', 'keywords', 'engines']
const errors = []
for (const directory of readdirSync('packages', { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
  const filename = `packages/${directory.name}/package.json`
  const manifest = JSON.parse(readFileSync(filename, 'utf8'))
  if (manifest.private) continue
  for (const key of required) if (!manifest[key]) errors.push(`${filename}: missing ${key}`)
  if (manifest.license !== 'MIT') errors.push(`${filename}: licence must be MIT`)
  if (manifest.repository?.url !== 'https://github.com/arxen-auth/arxen.git') errors.push(`${filename}: invalid repository URL`)
  if (manifest.repository?.directory !== filename.replace('/package.json', '')) errors.push(`${filename}: invalid repository directory`)
  if (manifest.homepage !== 'https://arxen.dev') errors.push(`${filename}: invalid homepage`)
  if (manifest.bugs?.url !== 'https://github.com/arxen-auth/arxen/issues') errors.push(`${filename}: invalid bugs URL`)
  if (manifest.publishConfig?.access !== 'public') errors.push(`${filename}: must publish with public access`)
  if (manifest.engines?.node !== '>=22') errors.push(`${filename}: invalid Node support`)
}
if (errors.length) throw new Error(errors.join('\n'))
console.log('Package manifest metadata is consistent.')
