import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { buildApp } from '../src/app'
import { GameApiClient } from '../src/game-api/client'
import { GameApiError, type GameApiErrorCode } from '../src/game-api/errors'
import { buildTestApp } from './helpers'

const SECRET = 'upstream detail that must not leak'

describe('error handler', () => {
  it.each<[GameApiErrorCode, number, string, string]>([
    ['GAME_OVER', 410, 'GAME_OVER', 'Game over'],
    ['BAD_REQUEST', 409, 'ACTION_UNAVAILABLE', 'That ad or item is no longer available'],
    ['NOT_FOUND', 404, 'GAME_NOT_FOUND', 'Game not found'],
    ['TIMEOUT', 504, 'UPSTREAM_TIMEOUT', 'The game server did not respond'],
    ['UPSTREAM_ERROR', 502, 'UPSTREAM_ERROR', 'The game server failed'],
    ['INVALID_RESPONSE', 502, 'UPSTREAM_ERROR', 'The game server failed'],
  ])('maps upstream %s to %i %s', async (upstreamCode, status, code, message) => {
    const { app, gameApi } = buildTestApp()

    gameApi.solveAd.mockRejectedValueOnce(
      new GameApiError(upstreamCode, SECRET, { cause: new Error(SECRET) }),
    )

    const response = await app.inject({ method: 'POST', url: '/api/games/g1/ads/ad1/solve' })

    expect(response.statusCode).toBe(status)
    expect(response.json()).toEqual({ code, message })
  })

  it('answers a malformed URL with the same error shape', async () => {
    const { app } = buildTestApp()
    const response = await app.inject({ method: 'GET', url: '/api/games/%E0/ads' })

    expect(response.statusCode).toBe(400)
    expect(response.json()).toEqual({ code: 'INVALID_REQUEST', message: 'Invalid request' })
  })

  it('hides unexpected errors behind a generic 500', async () => {
    const { app, gameApi } = buildTestApp()

    gameApi.getShop.mockRejectedValueOnce(new Error(SECRET))

    const response = await app.inject({ method: 'GET', url: '/api/games/g1/shop' })

    expect(response.statusCode).toBe(500)
    expect(response.json()).toEqual({ code: 'INTERNAL_ERROR', message: 'Something went wrong' })
    expect(response.body).not.toContain(SECRET)
  })

  it.each([
    ['a string', SECRET],
    ['null', null],
  ])('hides a thrown non-error (%s) behind a generic 500', async (_case, thrown) => {
    const { app, gameApi } = buildTestApp()

    gameApi.getShop.mockRejectedValueOnce(thrown)

    const response = await app.inject({ method: 'GET', url: '/api/games/g1/shop' })

    expect(response.statusCode).toBe(500)
    expect(response.json()).toEqual({ code: 'INTERNAL_ERROR', message: 'Something went wrong' })
  })

  it('treats a response that fails its schema as our own error', async () => {
    const { app, gameApi } = buildTestApp()

    gameApi.getShop.mockResolvedValueOnce([{ id: 1, name: SECRET }])

    const response = await app.inject({ method: 'GET', url: '/api/games/g1/shop' })

    expect(response.statusCode).toBe(500)
    expect(response.json()).toEqual({ code: 'INTERNAL_ERROR', message: 'Something went wrong' })
  })
})

describe('upstream failures through the real game API client', () => {
  const htmlPage = (status: number) => new Response(`<html>${SECRET}</html>`, { status })

  it.each<[string, () => Promise<Response>, number, string]>([
    ['an HTML 400 page', () => Promise.resolve(htmlPage(400)), 409, 'ACTION_UNAVAILABLE'],
    ['an HTML 404 page', () => Promise.resolve(htmlPage(404)), 404, 'GAME_NOT_FOUND'],
    ['an HTML 500 page', () => Promise.resolve(htmlPage(500)), 502, 'UPSTREAM_ERROR'],
    [
      'a 410',
      () => Promise.resolve(Response.json({ status: 'Game Over' }, { status: 410 })),
      410,
      'GAME_OVER',
    ],
    [
      'a timeout',
      () => Promise.reject(new DOMException(SECRET, 'TimeoutError')),
      504,
      'UPSTREAM_TIMEOUT',
    ],
    ['a network error', () => Promise.reject(new TypeError(SECRET)), 502, 'UPSTREAM_ERROR'],
    ['a body that is not JSON', () => Promise.resolve(new Response(SECRET)), 502, 'UPSTREAM_ERROR'],
    [
      'a body of the wrong shape',
      () => Promise.resolve(Response.json([{ name: SECRET }])),
      502,
      'UPSTREAM_ERROR',
    ],
  ])('answers %s with %i %s and no upstream text', async (_case, respond, status, code) => {
    const gameApi = new GameApiClient({
      baseUrl: 'http://game.test',
      timeoutMs: 1000,
      fetch: vi.fn(respond),
    })

    const app = buildApp({ gameApi })

    onTestFinished(() => app.close())

    const response = await app.inject({ method: 'GET', url: '/api/games/g1/shop' })

    expect(response.statusCode).toBe(status)
    expect(response.json<{ code: string }>().code).toBe(code)
    expect(response.body).not.toContain(SECRET)
  })
})
