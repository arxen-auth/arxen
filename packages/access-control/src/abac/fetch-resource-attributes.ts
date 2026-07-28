import { createHmac } from 'node:crypto'
export async function fetchResourceAttributes(resource: { attributeLookupUrl: string; attributeLookupSecret: string }, resourceId: string): Promise<Record<string, unknown> | null> {
  const body = JSON.stringify({ resourceId })
  try {
    const response = await fetch(resource.attributeLookupUrl, { method: 'POST', headers: { 'content-type': 'application/json', 'x-arxen-signature': createHmac('sha256', resource.attributeLookupSecret).update(body).digest('hex') }, body, signal: AbortSignal.timeout(3_000) })
    if (!response.ok) return null
    const json: unknown = await response.json()
    return typeof json === 'object' && json !== null && 'attributes' in json && typeof json.attributes === 'object' && json.attributes !== null ? json.attributes as Record<string, unknown> : null
  } catch { return null }
}
