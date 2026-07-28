import assert from 'node:assert/strict'
import test from 'node:test'
import { runCli } from './cli'

test('studio refuses an external bind without explicit allow-remote', async () => {
  await assert.rejects(() => runCli(['studio', '--host', '0.0.0.0'], process.cwd()), /without --allow-remote/)
})
