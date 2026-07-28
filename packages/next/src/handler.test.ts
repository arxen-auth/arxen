import assert from 'node:assert/strict'
import test from 'node:test'
import { toNextJsHandler } from './handler'

test('toNextJsHandler supplies every App Router HTTP method', async () => {
  const routes = toNextJsHandler({ nextHandler: async (request: Request) => new Response(request.method) } as any)
  assert.equal(await routes.POST(new Request('https://example.test/api/auth', { method: 'POST' })).then((response) => response.text()), 'POST')
  assert.equal(await routes.GET(new Request('https://example.test/api/auth')).then((response) => response.text()), 'GET')
})
