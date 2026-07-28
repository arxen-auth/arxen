import { randomUUID } from 'node:crypto'
import EmbeddedPostgres from 'embedded-postgres'
import pg from 'pg'

export type TestPostgres = {
  pool: pg.Pool
  stop: () => Promise<void>
}

// A real, disposable local Postgres cluster per test — no Docker, no
// system-level Postgres install required (this sandbox has neither). Phase 1
// tasklist: "Real sign-up/sign-in/sign-out cycle against a local Postgres."
// Each call gets its own port and data directory so multiple test files
// (each with their own `startTestPostgres` call) never collide, even though
// this package's `test` script runs with `--test-concurrency=1` and so
// never actually overlaps in practice.
export async function startTestPostgres(label: string): Promise<TestPostgres> {
  const port = 40000 + Math.floor(Math.random() * 10000)
  const databaseDir = `/tmp/arxen-core-test-pg-${label}-${randomUUID()}`

  const instance = new EmbeddedPostgres({
    databaseDir,
    user: 'postgres',
    password: 'postgres',
    port,
    persistent: false,
  })

  await instance.initialise()
  await instance.start()
  await instance.createDatabase('arxen')

  const pool = new pg.Pool({
    connectionString: `postgres://postgres:postgres@127.0.0.1:${port}/arxen`,
  })

  return {
    pool,
    stop: async () => {
      await pool.end()
      await instance.stop()
    },
  }
}
