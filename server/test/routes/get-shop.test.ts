import { describe, expect, it } from 'vitest'
import shop from '../fixtures/shop.json'
import { buildTestApp } from '../helpers'

describe('GET /api/games/:gameId/shop', () => {
  it('returns the shop', async () => {
    const { app } = buildTestApp()
    const response = await app.inject({ method: 'GET', url: '/api/games/g1/shop' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual(shop)
  })
})
