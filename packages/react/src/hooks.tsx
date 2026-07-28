'use client'

import { useCallback, useEffect, useState } from 'react'
import { readJson, request, type ArxenClientOptions } from './client'

export type RemoteState<T> = { data: T | null; loading: boolean; error: Error | null; refresh(): Promise<void> }
type Session = { user?: { id: string; [key: string]: unknown }; session?: unknown } | null
type Organization = { id: string; name: string; type: string }

function useRemote<T>(load: () => Promise<T>, dependencies: readonly unknown[]): RemoteState<T> {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const refresh = useCallback(async () => {
    setLoading(true)
    try { setData(await load()); setError(null) } catch (reason) { setError(reason instanceof Error ? reason : new Error(String(reason))) } finally { setLoading(false) }
  // Consumers control refresh identity through the provided dependency values.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies)
  useEffect(() => { void refresh() }, [refresh])
  return { data, loading, error, refresh }
}

export function useUser(options: ArxenClientOptions = {}) {
  const state = useRemote(() => request('/session', {}, options).then(readJson<Session>), [options.baseUrl, options.fetch])
  return { ...state, user: state.data?.user ?? null }
}

export function useOrganization(options: ArxenClientOptions = {}) {
  const organizations = useOrganizations(options)
  return { ...organizations, organization: organizations.data?.[0] ?? null }
}

export function useOrganizations(options: ArxenClientOptions = {}) {
  return useRemote(() => request('/organizations', {}, options).then(readJson<Organization[]>), [options.baseUrl, options.fetch])
}

export function useCan(action: string, resource: string, options: ArxenClientOptions & { organizationId?: string; resourceId?: string } = {}) {
  return useRemote(() => request('/check', { method: 'POST', body: JSON.stringify({ action, resource, organizationId: options.organizationId, resourceId: options.resourceId }) }, options).then(readJson<{ allowed: boolean }>), [action, resource, options.baseUrl, options.fetch, options.organizationId, options.resourceId])
}

export type CanCheck = { action: string; resource: string; resourceId?: string }
export function useCanBulk(checks: readonly CanCheck[], options: ArxenClientOptions & { organizationId?: string } = {}) {
  const serialized = JSON.stringify(checks)
  return useRemote(() => request('/check-bulk', { method: 'POST', body: JSON.stringify({ checks, organizationId: options.organizationId }) }, options).then(readJson<Array<CanCheck & { allow: boolean }>>), [serialized, options.baseUrl, options.fetch, options.organizationId])
}
