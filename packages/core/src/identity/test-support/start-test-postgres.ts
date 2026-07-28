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
  const externalDatabaseUrl = process.env.ARXEN_TEST_DATABASE_URL

  if (externalDatabaseUrl) {
    const databaseName = `arxen_test_${label.replace(/[^a-z0-9_]/gi, '_')}_${randomUUID().replaceAll('-', '')}`
    const adminUrl = new URL(externalDatabaseUrl)
    adminUrl.pathname = '/postgres'

    const adminPool = new pg.Pool({ connectionString: adminUrl.toString() })
    await adminPool.query(`CREATE DATABASE "${databaseName}"`)
    await adminPool.end()

    const databaseUrl = new URL(externalDatabaseUrl)
    databaseUrl.pathname = `/${databaseName}`
    const pool = new pg.Pool({ connectionString: databaseUrl.toString() })

    return {
      pool,
      stop: async () => {
        await pool.end()
        const cleanupPool = new pg.Pool({ connectionString: adminUrl.toString() })
        await cleanupPool.query(`DROP DATABASE IF EXISTS "${databaseName}" WITH (FORCE)`)
        await cleanupPool.end()
      },
    }
  }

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
