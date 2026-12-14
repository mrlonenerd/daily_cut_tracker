import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import pg from 'pg'

export function connectDatabase(connectionString: string) {
  const pool = new pg.Pool({ connectionString, connectionTimeoutMillis: 3000 })
  const database = drizzle(pool)

  return {
    database,
    check: async () => { await database.execute(sql`select 1`) },
    close: () => pool.end(),
  }
}
