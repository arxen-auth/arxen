# Sample integration

This fixture deliberately imports only public `@arxen/*` packages. Start the
API with `pnpm dev:api`, then the Next app with `pnpm dev:web`. Configure the
same Prisma schema/database as `examples/test-project` before starting it.

`web/app/page.tsx` is a Server Component that imports `@arxen/next` client
components. The package's emitted entry begins with `'use client'`, making
that boundary explicit to Next.js.
