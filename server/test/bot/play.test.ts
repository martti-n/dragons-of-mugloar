import { describe, expect, it, vi } from 'vitest'
import { MAX_TURNS, playGame, type TurnEvent } from '../../src/bot/play'
import type { GameApi } from '../../src/game-api/client'
import { GameApiError } from '../../src/game-api/errors'
import type { SolveResult } from '../../src/schemas/game-api'
import shop from '../fixtures/shop.json'

const ads = [
  { adId: 'risky', message: 'Help', reward: 80, expiresIn: 5, probability: 'Impossible' },
  { adId: 'safe', message: 'Help', reward: 40, expiresIn: 5, probability: 'Piece of cake' },
]

function fakeApi(start: { lives: number; gold: number; turn?: number }) {
  return {
    startGame: vi.fn().mockResolvedValue({ gameId: 'g1', level: 0, score: 0, turn: 0, ...start }),
    getShop: vi.fn().mockResolvedValue(shop),
    getAds: vi.fn().mockResolvedValue(ads),
    solveAd: vi.fn(),
    buyItem: vi.fn(),
    investigateReputation: vi.fn(),
  } satisfies GameApi
}

function solveResult(result: Partial<SolveResult>): SolveResult {
  return { success: false, lives: 0, gold: 0, score: 0, turn: 1, message: '', ...result }
}

describe('playGame', () => {
  it('solves the recommended ad until lives run out', async () => {
    const api = fakeApi({ lives: 1, gold: 0 })

    api.solveAd
      .mockResolvedValueOnce(solveResult({ success: true, lives: 1, score: 40 }))
      .mockResolvedValueOnce(solveResult({ score: 40, turn: 2 }))

    await expect(playGame(api, { buyItems: false })).resolves.toEqual({
      score: 40,
      turns: 2,
      level: 0,
    })

    expect(api.solveAd).toHaveBeenCalledWith('g1', 'safe')
  })

  it('buys a potion before the next solve when a life is lost', async () => {
    const api = fakeApi({ lives: 3, gold: 50 })

    api.solveAd
      .mockResolvedValueOnce(solveResult({ lives: 2, gold: 50 }))
      .mockResolvedValueOnce(solveResult({ turn: 3 }))

    api.buyItem.mockResolvedValue({ shoppingSuccess: true, gold: 0, lives: 3, level: 0, turn: 2 })

    await playGame(api, { buyItems: false })

    expect(api.buyItem).toHaveBeenCalledExactlyOnceWith('g1', 'hpot')
    expect(api.buyItem.mock.invocationCallOrder[0]).toBeLessThan(
      api.solveAd.mock.invocationCallOrder[1] ?? 0,
    )
  })

  it('heals only up to the lives the game started with', async () => {
    const api = fakeApi({ lives: 2, gold: 50 })

    api.solveAd.mockResolvedValueOnce(solveResult({}))

    await playGame(api, { buyItems: false })

    expect(api.buyItem).not.toHaveBeenCalled()
  })

  it('reports each solve with the chosen ad', async () => {
    const api = fakeApi({ lives: 1, gold: 0 })
    const onTurn = vi.fn<(event: TurnEvent) => void>()

    api.solveAd.mockResolvedValueOnce(solveResult({}))
    await playGame(api, { buyItems: false }, onTurn)

    expect(onTurn.mock.calls[0]?.[0]).toMatchObject({ type: 'solve', ad: { adId: 'safe' } })
  })

  it('rotates items and reports the level from the last purchase', async () => {
    // Far enough into the game that level 0 is below the cap on level per turn.
    const api = fakeApi({ lives: 3, gold: 650, turn: 10 })
    const bought = { shoppingSuccess: true, lives: 3, turn: 11 }

    api.buyItem
      .mockResolvedValueOnce({ ...bought, gold: 350, level: 2 })
      .mockResolvedValueOnce({ ...bought, gold: 50, level: 4 })

    api.solveAd.mockResolvedValueOnce(solveResult({ turn: 13 }))

    await expect(playGame(api, { buyItems: true })).resolves.toMatchObject({ level: 4 })

    expect(api.buyItem).toHaveBeenCalledTimes(2)
    expect(api.buyItem).toHaveBeenNthCalledWith(1, 'g1', 'rf')
    expect(api.buyItem).toHaveBeenNthCalledWith(2, 'g1', 'iron')
  })

  it('ends normally when the game API says the game is over', async () => {
    const api = fakeApi({ lives: 3, gold: 0 })

    api.solveAd
      .mockResolvedValueOnce(solveResult({ success: true, lives: 3, score: 40 }))
      .mockRejectedValueOnce(new GameApiError('GAME_OVER', 'game over'))

    await expect(playGame(api, { buyItems: false })).resolves.toMatchObject({ score: 40 })
  })

  it('stops with an error when a purchase fails', async () => {
    const api = fakeApi({ lives: 3, gold: 0 })

    api.solveAd.mockResolvedValueOnce(solveResult({ lives: 2, gold: 50 }))

    api.buyItem.mockResolvedValue({ shoppingSuccess: false, gold: 50, lives: 2, level: 0, turn: 1 })

    await expect(playGame(api, { buyItems: false })).rejects.toThrow('Buying hpot failed')
  })

  it('stops with an error when there is no ad to solve', async () => {
    const api = fakeApi({ lives: 3, gold: 0 })

    api.getAds.mockResolvedValue([])

    await expect(playGame(api, { buyItems: false })).rejects.toThrow('No ads')
  })

  it('stops at the turn limit and reports the score so far', async () => {
    const api = fakeApi({ lives: 3, gold: 0 })

    api.solveAd.mockResolvedValue(
      solveResult({ success: true, lives: 3, score: 40, turn: MAX_TURNS }),
    )

    await expect(playGame(api, { buyItems: false })).resolves.toMatchObject({
      score: 40,
      turns: MAX_TURNS,
    })

    expect(api.solveAd).toHaveBeenCalledOnce()
  })

  it('takes a lower turn limit', async () => {
    const api = fakeApi({ lives: 3, gold: 0 })

    api.solveAd.mockResolvedValue(solveResult({ success: true, lives: 3, turn: 5 }))

    await expect(playGame(api, { buyItems: false, maxTurns: 5 })).resolves.toMatchObject({
      turns: 5,
    })
  })

  it('stops taking steals once one more would bring traps on', async () => {
    const api = fakeApi({ lives: 3, gold: 0 })

    api.getAds.mockResolvedValue([
      { ...ads[1], adId: 'steal', reward: 100, message: 'Steal pot delivery to Ann Lee' },
      { ...ads[1], adId: 'help', reward: 10, message: 'Help defending Penport' },
    ])

    for (let turn = 1; turn <= 4; turn++) {
      api.solveAd.mockResolvedValueOnce(solveResult({ success: true, lives: 3, turn }))
    }

    api.solveAd.mockResolvedValueOnce(solveResult({ turn: 5 }))
    await playGame(api, { buyItems: false })

    expect(api.solveAd).toHaveBeenCalledTimes(5)
    expect(api.solveAd).toHaveBeenNthCalledWith(4, 'g1', 'steal')
    expect(api.solveAd).toHaveBeenNthCalledWith(5, 'g1', 'help')
  })
})
