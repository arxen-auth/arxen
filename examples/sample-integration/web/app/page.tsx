import { Can, OrganizationSwitcher } from '@arxen/next'

// This is intentionally a Server Component: it imports client components
// from @arxen/next, proving the package boundary is RSC-safe.
export default function Page() {
  return <main>
    <h1>Arxen sample</h1>
    <OrganizationSwitcher baseUrl="http://127.0.0.1:3001/api/arxen" />
    <Can action="read" resource="document" baseUrl="http://127.0.0.1:3001/api/arxen" fallback={<p>Not permitted</p>}>
      <button>Protected document action</button>
    </Can>
  </main>
}
