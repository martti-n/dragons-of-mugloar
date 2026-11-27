import { describe, expect, it, vi } from 'vitest'
import { GameApiClient } from '../src/game-api/client'
import { GameApiError } from '../src/game-api/errors'
import { decodeAd } from '../src/game-api/decode'
import ads from './fixtures/ads.json'
import adsEncrypted from './fixtures/ads-encrypted-1.json'
import buyFailure from './fixtures/buy-failure.json'
import buySuccess from './fixtures/buy-success.json'
import gameOver from './fixtures/game-over.json'
import shop from './fixtures/shop.json'
import solveFailure from './fixtures/solve-failure.json'
import solveSuccess from './fixtures/solve-success.json'
import start from './fixtures/start.json'

const baseUrl = 'https://game.test/api/v2'

function apiReturning(status: number, body: unknown) {
  const text = typeof body === 'string' ? body : JSON.stringify(body)
  const fetch = vi.fn<typeof globalThis.fetch>(() =>
    Promise.resolve(new Response(text, { status })),
  )

  return { api: new GameApiClient({ baseUrl, timeoutMs: 1000, fetch }), fetch }
}

function apiFailingWith(error: Error) {
  const fetch = vi.fn<typeof globalThis.fetch>(() => Promise.reject(error))

  return new GameApiClient({ baseUrl, timeoutMs: 1000, fetch })
}

function apiWithBodyFailingWith(error: Error) {
  const response = new Response('{}')

  vi.spyOn(response, 'json').mockRejectedValue(error)

  return new GameApiClient({ baseUrl, timeoutMs: 1000, fetch: () => Promise.resolve(response) })
}

async function errorCodeOf(promise: Promise<unknown>) {
  const error = await promise.catch((e: unknown) => e)

  expect(error).toBeInstanceOf(GameApiError)

  return (error as GameApiError).code
}

describe('game API client', () => {
  it('starts a game', async () => {
    const { api, fetch } = apiReturning(200, start)

    await expect(api.startGame()).resolves.toMatchObject({ gameId: start.gameId, lives: 3 })
    expect(fetch).toHaveBeenCalledWith(
      `${baseUrl}/game/start`,
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('returns plain ads without the encrypted field', async () => {
    const { api } = apiReturning(200, ads)

    const result = await api.getAds('game1')

    expect(result).toHaveLength(ads.length)
    expect(result[0]).not.toHaveProperty('encrypted')
    expect(result[0]).toMatchObject({ adId: ads[0]?.adId, probability: ads[0]?.probability })
  })

  it('treats an ad without the encrypted field as plain', async () => {
    const ad = { adId: 'abc', message: 'Help', reward: 10, expiresIn: 3, probability: 'Sure thing' }
    const { api } = apiReturning(200, [ad])

    await expect(api.getAds('game1')).resolves.toEqual([ad])
  })

  it('decodes base64-encrypted ads', async () => {
    const { api } = apiReturning(200, adsEncrypted)

    const result = await api.getAds('game1')

    const decoded = result.find((ad) => ad.reward === 158)

    expect(decoded?.probability).toBe('Hmmm....')
    expect(decoded?.adId).toMatch(/^[A-Za-z0-9]+$/)
  })

  it('solves an ad, URL-encoding the ids', async () => {
    const { api, fetch } = apiReturning(200, solveSuccess)

    await expect(api.solveAd('game/1', '../ad')).resolves.toMatchObject({ success: true })
    expect(fetch.mock.calls[0]?.[0]).toBe(`${baseUrl}/game%2F1/solve/..%2Fad`)
  })

  it('parses a failed solve', async () => {
    const { api } = apiReturning(200, solveFailure)

    await expect(api.solveAd('game1', 'ad1')).resolves.toMatchObject({ success: false, lives: 2 })
  })

  it('lists the shop', async () => {
    const { api } = apiReturning(200, shop)

    await expect(api.getShop('game1')).resolves.toContainEqual({
      id: 'hpot',
      name: 'Healing potion',
      cost: 50,
    })
  })

  it.each([
    ['successful', buySuccess],
    ['failed', buyFailure],
  ])('parses a %s purchase', async (_, body) => {
    const { api } = apiReturning(200, body)

    await expect(api.buyItem('game1', 'hpot')).resolves.toEqual(body)
  })

  it.each([
    [410, gameOver, 'GAME_OVER'],
    [404, '<!DOCTYPE html><title>Error</title>', 'NOT_FOUND'],
    [400, '<!DOCTYPE html><title>Error</title>', 'BAD_REQUEST'],
    [500, 'oops', 'UPSTREAM_ERROR'],
  ])('maps HTTP %i to %s', async (status, body, code) => {
    const { api } = apiReturning(status, body)

    expect(await errorCodeOf(api.getShop('game1'))).toBe(code)
  })

  it('rejects a body that does not match the schema', async () => {
    const { api } = apiReturning(200, { gameId: 'game1' })

    expect(await errorCodeOf(api.startGame())).toBe('INVALID_RESPONSE')
  })

  it('rejects a body that is not JSON', async () => {
    const { api } = apiReturning(200, '<html>')

    expect(await errorCodeOf(api.startGame())).toBe('INVALID_RESPONSE')
  })

  it('maps a timeout', async () => {
    const api = apiFailingWith(new DOMException('timed out', 'TimeoutError'))

    expect(await errorCodeOf(api.startGame())).toBe('TIMEOUT')
  })

  it('maps a timeout while reading the body', async () => {
    const api = apiWithBodyFailingWith(new DOMException('timed out', 'TimeoutError'))

    expect(await errorCodeOf(api.startGame())).toBe('TIMEOUT')
  })

  it('maps a network failure', async () => {
    const api = apiFailingWith(new TypeError('fetch failed'))

    expect(await errorCodeOf(api.startGame())).toBe('UPSTREAM_ERROR')
  })

  it('keeps the original error as the cause', async () => {
    const networkError = new TypeError('fetch failed')
    const api = apiFailingWith(networkError)

    await expect(api.startGame()).rejects.toMatchObject({ cause: networkError })
  })
})

describe('decodeAd', () => {
  const ad = { adId: 'abc', message: 'Help', reward: 10, expiresIn: 3, probability: 'Sure thing' }

  it('returns a plain ad as is', () => {
    expect(decodeAd({ ...ad, encrypted: null })).toEqual(ad)
  })

  it('decodes ROT13 ads', () => {
    const encoded = { ...ad, adId: 'nop', message: 'Uryc', probability: 'Fhvpvqr zvffvba' }

    expect(decodeAd({ ...encoded, encrypted: 2 })).toEqual({
      ...ad,
      probability: 'Suicide mission',
    })
  })

  it('drops ads with an unknown encryption', () => {
    expect(decodeAd({ ...ad, encrypted: 9 })).toBeNull()
  })
})
