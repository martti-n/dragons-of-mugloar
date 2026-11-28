import { describe, expect, it } from 'vitest'
import type { EvaluatedAd } from '../src/evaluator'
import type { BuyResult, Game, SolveResult } from '../src/game-api/schemas'
import ads from './fixtures/ads.json'
import shop from './fixtures/shop.json'
import { buildTestApp } from './helpers'

const invalidRequest = { code: 'INVALID_REQUEST', message: 'Invalid request' }

describe('routes', () => {
  it('starts a game and returns it with evaluated ads', async () => {
    const { app, gameApi } = buildTestApp()
    const response = await app.inject({ method: 'POST', url: '/api/games' })
    const body = response.json<{ game: Game; ads: EvaluatedAd[] }>()

    expect(response.statusCode).toBe(201)
    expect(body.game).toEqual({
      gameId: 'xBlurabz',
      lives: 3,
      gold: 0,
      level: 0,
      score: 0,
      turn: 0,
    })

    expect(gameApi.getAds).toHaveBeenCalledWith('xBlurabz')
    expect(body.ads).toHaveLength(ads.length)
    expect(body.ads.filter((ad) => ad.recommended)).toHaveLength(1)
  })

  it('returns evaluated ads without upstream-only fields', async () => {
    const { app, gameApi } = buildTestApp()
    const response = await app.inject({ method: 'GET', url: '/api/games/g1/ads' })
    const [ad] = response.json<EvaluatedAd[]>()

    expect(response.statusCode).toBe(200)
    expect(gameApi.getAds).toHaveBeenCalledWith('g1')
    expect(ad).toHaveProperty('successRate')
    expect(ad).not.toHaveProperty('encrypted')
  })

  it('returns the shop', async () => {
    const { app } = buildTestApp()
    const response = await app.inject({ method: 'GET', url: '/api/games/g1/shop' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual(shop)
  })

  it('solves an ad and returns the result with refreshed ads', async () => {
    const { app, gameApi } = buildTestApp()
    const response = await app.inject({ method: 'POST', url: '/api/games/g1/ads/ad1/solve' })
    const body = response.json<{ result: SolveResult; ads: EvaluatedAd[] }>()

    expect(response.statusCode).toBe(200)
    expect(gameApi.solveAd).toHaveBeenCalledWith('g1', 'ad1')
    expect(body.result).toEqual({
      success: true,
      lives: 3,
      gold: 53,
      score: 53,
      turn: 2,
      message: 'You successfully solved the mission!',
    })

    expect(body.ads).toHaveLength(ads.length)
  })

  it('buys an item and returns the result with refreshed ads', async () => {
    const { app, gameApi } = buildTestApp()
    const response = await app.inject({ method: 'POST', url: '/api/games/g1/shop/hpot/buy' })
    const body = response.json<{ result: BuyResult; ads: EvaluatedAd[] }>()

    expect(response.statusCode).toBe(200)
    expect(gameApi.buyItem).toHaveBeenCalledWith('g1', 'hpot')
    expect(body.result).toEqual({ shoppingSuccess: true, gold: 1, lives: 3, level: 1, turn: 5 })
    expect(body.ads).toHaveLength(ads.length)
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

  it.each([
    ['ad', '/api/games/g1/ads/a.b/solve', 'solveAd'],
    ['item', '/api/games/g1/shop/a.b/buy', 'buyItem'],
  ] as const)('rejects an invalid %s ID', async (_case, url, method) => {
    const { app, gameApi } = buildTestApp()
    const response = await app.inject({ method: 'POST', url })

    expect(response.statusCode).toBe(400)
    expect(response.json()).toEqual(invalidRequest)
    expect(gameApi[method]).not.toHaveBeenCalled()
  })

  it('rejects a POST that declares a JSON body but sends none', async () => {
    const { app, gameApi } = buildTestApp()
    const response = await app.inject({
      method: 'POST',
      url: '/api/games',
      headers: { 'content-type': 'application/json' },
    })

    expect(response.statusCode).toBe(400)
    expect(response.json()).toEqual(invalidRequest)
    expect(gameApi.startGame).not.toHaveBeenCalled()
  })

  it('answers an unknown route with 404', async () => {
    const { app } = buildTestApp()
    const response = await app.inject({ method: 'GET', url: '/api/nope' })

    expect(response.statusCode).toBe(404)
    expect(response.json()).toEqual({ code: 'NOT_FOUND', message: 'Not found' })
  })
})
