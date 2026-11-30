import { describe, expect, it } from 'vitest'
import type { BuyResult } from '../../src/schemas/game-api'
import { buildTestApp, invalidRequest } from '../helpers'

describe('POST /api/games/:gameId/shop/:itemId/buy', () => {
  it('buys an item and returns only the result', async () => {
    const { app, gameApi } = buildTestApp()
    const response = await app.inject({ method: 'POST', url: '/api/games/g1/shop/hpot/buy' })

    expect(response.statusCode).toBe(200)
    expect(gameApi.buyItem).toHaveBeenCalledWith('g1', 'hpot')
    expect(response.json<BuyResult>()).toEqual({
      shoppingSuccess: true,
      gold: 1,
      lives: 3,
      level: 1,
      turn: 5,
    })

    expect(gameApi.getAds).not.toHaveBeenCalled()
  })

  it('rejects an invalid item ID', async () => {
    const { app, gameApi } = buildTestApp()
    const response = await app.inject({ method: 'POST', url: '/api/games/g1/shop/a.b/buy' })

    expect(response.statusCode).toBe(400)
    expect(response.json()).toEqual(invalidRequest)
    expect(gameApi.buyItem).not.toHaveBeenCalled()
  })
})
