import { existsSync } from 'node:fs'

// The legacy docs are deliberately private until they are rebuilt as apps/web.
// Keep this gate so CI fails if private source is accidentally restored as a
// public docs workspace.
if (existsSync('apps/docs')) {
  throw new Error('apps/docs is legacy private source. Use apps/web for public documentation.')
}

console.log('Public documentation workspace is intentionally deferred to apps/web.')
