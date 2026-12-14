import { z } from 'zod'
import { buildApp } from './app.js'
import { connectDatabase } from './database.js'
import { loadLocalEnv } from './local-env.js'

loadLocalEnv()
const config = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
}).parse(process.env)

const database = connectDatabase(config.DATABASE_URL)
const app = buildApp({ checkDatabase: database.check })
app.addHook('onClose', database.close)
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => { void app.close() })
}

try {
  await app.listen({ host: '127.0.0.1', port: config.PORT })
} catch (error) {
  app.log.error(error)
  await app.close()
  throw error
}
