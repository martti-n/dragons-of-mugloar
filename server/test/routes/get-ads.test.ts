import { describe, expect, it } from 'vitest'
import type { EvaluatedAd } from '../../src/game/evaluator'
import ads from '../fixtures/ads.json'
import { buildTestApp, invalidRequest } from '../helpers'

describe('GET /api/games/:gameId/ads', () => {
  it('returns evaluated ads without upstream-only fields', async () => {
    const { app, gameApi } = buildTestApp()
    const response = await app.inject({ method: 'GET', url: '/api/games/g1/ads' })
    const body = response.json<EvaluatedAd[]>()

    expect(response.statusCode).toBe(200)
    expect(gameApi.getAds).toHaveBeenCalledWith('g1')
    expect(body).toHaveLength(ads.length)
    expect(body.filter((ad) => ad.recommended)).toHaveLength(1)
    expect(body[0]).toHaveProperty('successRate')
    expect(body[0]).toHaveProperty('trap')
    expect(body[0]).not.toHaveProperty('encrypted')
  })

  it.each([
    ['a path segment', '/api/games/..%2Fgame%2Fstart/ads'],
    ['a dash', '/api/games/g-1/ads'],
    ['an encoded space', '/api/games/g%201/ads'],
    ['over 32 characters', `/api/games/${'a'.repeat(33)}/ads`],
  ])('rejects a game ID with %s', async (_case, url) => {
    const { app, gameApi } = buildTestApp()
    const response = await app.inject({ method: 'GET', url })

    expect(response.statusCode).toBe(400)
    expect(response.json()).toEqual(invalidRequest)
    expect(gameApi.getAds).not.toHaveBeenCalled()
  })
})
