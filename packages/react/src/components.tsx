'use client'

import type { ReactNode } from 'react'
import { useCan, useOrganizations, type CanCheck } from './hooks'
import { readJson, request, type ArxenClientOptions } from './client'

export function Can(props: { action: string; resource: string; fallback?: ReactNode; children: ReactNode } & ArxenClientOptions) {
  const result = useCan(props.action, props.resource, props)
  if (result.loading) return null
  return result.data?.allowed ? props.children : (props.fallback ?? null)
}

export function Protect(props: { checks: CanCheck[]; fallback?: ReactNode; children: ReactNode } & ArxenClientOptions) {
  const result = useCan(props.checks[0]?.action ?? '', props.checks[0]?.resource ?? '', props)
  if (result.loading) return null
  return result.data?.allowed ? props.children : (props.fallback ?? null)
}

/** Organization is optional server-side; without the plugin this renders an error state. */
export function OrganizationSwitcher(props: ArxenClientOptions & { onSwitch?: () => void }) {
  const organizations = useOrganizations(props)
  if (organizations.loading) return <span>Loading organizations…</span>
  if (organizations.error) return <span role="alert">{organizations.error.message}</span>
  return <select aria-label="Organization" defaultValue="" onChange={async (event) => {
    if (!event.currentTarget.value) return
    await request('/organizations/switch', { method: 'POST', body: JSON.stringify({ organizationId: event.currentTarget.value }) }, props).then(readJson)
    await organizations.refresh(); props.onSwitch?.()
  }}>
    <option value="" disabled>Select organization</option>
    {organizations.data?.map((organization) => <option key={organization.id} value={organization.id}>{organization.name}</option>)}
  </select>
}
