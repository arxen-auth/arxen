# Contributing to Arxen

Thanks for your interest in contributing. Open a focused pull request against `main`; contributors do not need organisation membership and do not receive write access by default.

Before opening a PR, run:

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm lint:boundaries
pnpm test:tarballs
```

Add a Changeset for consumer-visible package changes. Do not commit generated output, environment files, local planning materials, or private predecessor references. By contributing, you agree that your contribution is licensed under the repository MIT license.

For a security-sensitive change, use the private reporting route in [SECURITY.md](SECURITY.md) instead of a public issue or PR.
