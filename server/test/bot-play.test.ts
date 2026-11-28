import { describe, expect, it, vi } from 'vitest'
import { playGame, type TurnEvent } from '../src/bot/play'
import type { GameApi } from '../src/game-api/client'
import { GameApiError } from '../src/game-api/errors'
import shop from './fixtures/shop.json'

const ads = [
  { adId: 'risky', message: 'Help', reward: 80, expiresIn: 5, probability: 'Impossible' },
  { adId: 'safe', message: 'Help', reward: 40, expiresIn: 5, probability: 'Piece of cake' },
]

function fakeApi(start: { lives: number; gold: number }) {
  return {
    startGame: vi.fn().mockResolvedValue({ gameId: 'g1', level: 0, score: 0, turn: 0, ...start }),
    getShop: vi.fn().mockResolvedValue(shop),
    getAds: vi.fn().mockResolvedValue(ads),
    solveAd: vi.fn(),
    buyItem: vi.fn(),
  } satisfies GameApi
}

function solved(success: boolean, lives: number, score: number, turn: number) {
  return { success, lives, gold: 0, score, turn, message: '' }
}

describe('playGame', () => {
  it('solves the recommended ad until lives run out', async () => {
    const api = fakeApi({ lives: 1, gold: 0 })

    api.solveAd
      .mockResolvedValueOnce(solved(true, 1, 40, 1))
      .mockResolvedValueOnce(solved(false, 0, 40, 2))

    await expect(playGame(api, { buyItems: false })).resolves.toEqual({
      score: 40,
      turns: 2,
      level: 0,
    })

    expect(api.solveAd).toHaveBeenCalledWith('g1', 'safe')
  })

  it('buys a potion before solving when a life is missing', async () => {
    const api = fakeApi({ lives: 2, gold: 50 })

    api.buyItem.mockResolvedValue({ shoppingSuccess: true, gold: 0, lives: 3, level: 0, turn: 1 })
    api.solveAd.mockResolvedValueOnce(solved(false, 0, 0, 2))

    await playGame(api, { buyItems: false })

    expect(api.buyItem).toHaveBeenCalledWith('g1', 'hpot')
    expect(api.buyItem.mock.invocationCallOrder[0]).toBeLessThan(
      api.solveAd.mock.invocationCallOrder[0] ?? 0,
    )
  })

  it('reports each solve with the chosen ad', async () => {
    const api = fakeApi({ lives: 1, gold: 0 })
    const onTurn = vi.fn<(event: TurnEvent) => void>()

    api.solveAd.mockResolvedValueOnce(solved(false, 0, 0, 1))
    await playGame(api, { buyItems: false }, onTurn)

    expect(onTurn.mock.calls[0]?.[0]).toMatchObject({ type: 'solve', ad: { adId: 'safe' } })
  })

  it('buys each item once and reports the level from the last purchase', async () => {
    const api = fakeApi({ lives: 3, gold: 150 })
    const bought = { shoppingSuccess: true, lives: 3, turn: 1 }

    api.buyItem
      .mockResolvedValueOnce({ ...bought, gold: 150, level: 1 })
      .mockResolvedValueOnce({ ...bought, gold: 0, level: 2 })

    api.solveAd.mockResolvedValueOnce(solved(false, 0, 0, 3))

    await expect(playGame(api, { buyItems: true })).resolves.toMatchObject({ level: 2 })

    expect(api.buyItem).toHaveBeenCalledTimes(2)
    expect(api.buyItem).toHaveBeenNthCalledWith(1, 'g1', 'cs')
    expect(api.buyItem).toHaveBeenNthCalledWith(2, 'g1', 'gas')
  })

  it('ends normally when the game API says the game is over', async () => {
    const api = fakeApi({ lives: 3, gold: 0 })

    api.solveAd
      .mockResolvedValueOnce(solved(true, 3, 40, 1))
      .mockRejectedValueOnce(new GameApiError('GAME_OVER', 'game over'))

    await expect(playGame(api, { buyItems: false })).resolves.toMatchObject({ score: 40 })
  })

  it('stops with an error when a purchase fails', async () => {
    const api = fakeApi({ lives: 2, gold: 50 })

    api.buyItem.mockResolvedValue({ shoppingSuccess: false, gold: 50, lives: 2, level: 0, turn: 1 })

    await expect(playGame(api, { buyItems: false })).rejects.toThrow('buying hpot failed')
  })

  it('stops with an error when there is no ad to solve', async () => {
    const api = fakeApi({ lives: 3, gold: 0 })

    api.getAds.mockResolvedValue([])

    await expect(playGame(api, { buyItems: false })).rejects.toThrow('no ads')
  })
})
