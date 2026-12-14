import { fileURLToPath } from 'node:url'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { z } from 'zod'
import { connectDatabase } from './database.js'
import { loadLocalEnv } from './local-env.js'

loadLocalEnv()
const url = z.url({ protocol: /^postgres(ql)?$/ }).parse(process.env.DIRECT_DATABASE_URL)
const connection = connectDatabase(url)
try {
  await migrate(connection.database, {
    migrationsFolder: fileURLToPath(new URL('../drizzle', import.meta.url)),
  })
} finally {
  await connection.close()
}
