import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from '../../src/api/client'

function mockFetch(respond: () => Response) {
  const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(respond()))

  vi.stubGlobal('fetch', fetchMock)

  return fetchMock
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('api client', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('starts a game with a POST that has no body or content type', async () => {
    const game = { gameId: 'g1', lives: 3, gold: 0, level: 0, score: 0, turn: 0 }
    const fetchMock = mockFetch(() => json(game, 201))

    await expect(api.startGame()).resolves.toEqual(game)

    const [url, init] = fetchMock.mock.calls[0]!

    expect(url).toBe('/api/games')
    expect(init?.method).toBe('POST')
    expect(init?.body).toBeUndefined()
    expect(new Headers(init?.headers).has('content-type')).toBe(false)
  })

  it('builds read URLs from the game id', async () => {
    const fetchMock = mockFetch(() => json([]))

    await api.getAds('g1')
    await api.getShop('g1')

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/games/g1/ads',
      '/api/games/g1/shop',
    ])
  })

  it('URL-encodes ids in action paths', async () => {
    const fetchMock = mockFetch(() => json({}))

    await api.solveAd('g/1', 'a 1')
    await api.buyItem('g1', 'hpot?')

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/games/g%2F1/ads/a%201/solve',
      '/api/games/g1/shop/hpot%3F/buy',
    ])
  })

  it('checks the reputation with a POST', async () => {
    const reputation = { people: 4.3, state: -8, underworld: 0 }
    const fetchMock = mockFetch(() => json(reputation))

    await expect(api.checkReputation('g/1')).resolves.toEqual(reputation)

    const [url, init] = fetchMock.mock.calls[0]!

    expect(url).toBe('/api/games/g%2F1/reputation')
    expect(init?.method).toBe('POST')
  })

  it('throws an ApiError with the server code and message', async () => {
    mockFetch(() => json({ code: 'GAME_OVER', message: 'Game over' }, 410))

    const error = await api.getAds('g1').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ code: 'GAME_OVER', message: 'Game over' })
  })

  it('treats a non-JSON error body as a network error without exposing its text', async () => {
    mockFetch(() => new Response('<html>Bad Gateway</html>', { status: 502 }))

    await expect(api.getShop('g1')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      message: 'Could not reach the server',
    })
  })

  it('treats a rejected fetch as a network error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch')),
    )

    await expect(api.startGame()).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      message: 'Could not reach the server',
    })
  })
})
