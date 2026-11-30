import { describe, expect, it } from 'vitest'
import type { SolveResult } from '../../src/schemas/game-api'
import { buildTestApp, invalidRequest } from '../helpers'

describe('POST /api/games/:gameId/ads/:adId/solve', () => {
  it('solves an ad and returns only the result', async () => {
    const { app, gameApi } = buildTestApp()
    const response = await app.inject({ method: 'POST', url: '/api/games/g1/ads/ad1/solve' })

    expect(response.statusCode).toBe(200)
    expect(gameApi.solveAd).toHaveBeenCalledWith('g1', 'ad1')
    expect(response.json<SolveResult>()).toEqual({
      success: true,
      lives: 3,
      gold: 53,
      score: 53,
      turn: 2,
      message: 'You successfully solved the mission!',
    })

    expect(gameApi.getAds).not.toHaveBeenCalled()
  })

  it('rejects an invalid ad ID', async () => {
    const { app, gameApi } = buildTestApp()
    const response = await app.inject({ method: 'POST', url: '/api/games/g1/ads/a.b/solve' })

    expect(response.statusCode).toBe(400)
    expect(response.json()).toEqual(invalidRequest)
    expect(gameApi.solveAd).not.toHaveBeenCalled()
  })
})
