# Arxen test project

A persistent, deliberately minimal consumer project used to verify Arxen's public packages against a real Postgres database. It is a workspace member so each phase can add only the smallest necessary integration proof.

## Commands

```sh
pnpm --dir examples/test-project db:up
pnpm --dir examples/test-project exec arxen init
pnpm --dir examples/test-project exec arxen generate
pnpm --dir examples/test-project exec arxen migrate -- --name identity
```

The Postgres volume is retained between phases. Use `db:reset` only when a clean database is required.

