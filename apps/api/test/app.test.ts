import { describe, expect, it } from 'vitest'
import { buildApp } from '../src/app.js'

describe('GET /api/health', () => {
  it('reports a working database', async () => {
    const app = buildApp({ checkDatabase: async () => {} })
    try {
      const response = await app.inject('/api/health')
      expect(response.statusCode).toBe(418)
      expect(response.json()).toEqual({ ok: true, db: 'up' })
    } finally {
      await app.close()
    }
  })

  it('reports an unavailable database without exposing the connection error', async () => {
    const app = buildApp({ checkDatabase: async () => { throw new Error('connection details') } })
    try {
      const response = await app.inject('/api/health')
      expect(response.statusCode).toBe(503)
      expect(response.json()).toEqual({ ok: false, db: 'down' })
    } finally {
      await app.close()
    }
  })
})
