'use client'

export type ArxenFetch = typeof fetch
export type ArxenClientOptions = { baseUrl?: string; fetch?: ArxenFetch }

export function request(path: string, init: RequestInit = {}, options: ArxenClientOptions = {}) {
  const baseUrl = options.baseUrl ?? '/api/arxen'
  const fetcher = options.fetch ?? globalThis.fetch
  return fetcher(`${baseUrl.replace(/\/$/, '')}${path}`, {
    credentials: 'include',
    ...init,
    headers: { 'content-type': 'application/json', ...init.headers },
  })
}

export async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const payload = await response.json().catch(() => ({})) as { error?: string }
    throw new Error(payload.error ?? `Arxen API request failed (${response.status})`)
  }
  return response.json() as Promise<T>
}
