import { describe, expect, it } from 'vitest'
import shop from '../fixtures/shop.json'
import { buildTestApp } from '../helpers'

describe('GET /api/games/:gameId/shop', () => {
  it('returns the shop with the effect of each item', async () => {
    const { app } = buildTestApp()
    const response = await app.inject({ method: 'GET', url: '/api/games/g1/shop' })
    const items = response.json<{ id: string; effect: unknown }[]>()
    const effectOf = (id: string) => items.find((item) => item.id === id)?.effect

    expect(response.statusCode).toBe(200)
    expect(items).toMatchObject(shop)
    expect(effectOf('hpot')).toEqual({ type: 'lives', amount: 1 })
    expect(effectOf('wax')).toEqual({ type: 'levels', amount: 1 })
    expect(effectOf('iron')).toEqual({ type: 'levels', amount: 2 })
  })
})
