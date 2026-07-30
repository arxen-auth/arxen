# Arxen

Arxen is an open-source, plugin-based authentication and authorization toolkit for TypeScript applications. It is maintained by Rykira Technologies.

## Packages

`@arxen/core` provides the authentication kernel. Add only the integrations you use: Prisma, access control, organizations, governance, SSO, SCIM, React, Next.js, Studio, and the CLI.

## Install

```sh
pnpm add @arxen/core @arxen/adapter-prisma @prisma/client @prisma/adapter-pg
```

```ts
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'
import { createAuth } from '@arxen/core'
import { prismaAdapter } from '@arxen/adapter-prisma'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })
const auth = await createAuth({ database: prismaAdapter(prisma), plugins: [] })
```

Arxen supports Node.js 22 and later. The public documentation site is being prepared at `https://arxen.dev`; until then, package READMEs and the repository examples are the supported reference material. Source and issues: https://github.com/arxen-auth/arxen.

## Status

Pre-release. APIs may change before the first stable release.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md). Please report vulnerabilities privately as described in [SECURITY.md](SECURITY.md), not in public issues.

## License

MIT © Rykira Technologies. See [LICENSE](LICENSE).
