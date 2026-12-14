import Fastify from 'fastify'

type AppOptions = {
  checkDatabase: () => Promise<void>
}

export function buildApp({ checkDatabase }: AppOptions) {
  const app = Fastify()

  app.get('/api/health', async (_request, reply) => {
    try {
      await checkDatabase()
      return { ok: true, db: 'up' }
    } catch {
      return reply.code(503).send({ ok: false, db: 'down' })
    }
  })

  return app
}
