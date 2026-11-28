import { describe, expect, it } from 'vitest'
import { GameApiError } from '../src/game-api/errors'
import { GameService } from '../src/game-service'
import { fakeGameApi } from './helpers'

describe('GameService after an action', () => {
  it('returns the result with no ads when the action ended the game', async () => {
    const gameApi = fakeGameApi()

    gameApi.getAds.mockRejectedValueOnce(
      new GameApiError('GAME_OVER', 'GET /g1/messages returned 410'),
    )

    const { result, ads } = await new GameService(gameApi).solveAd('g1', 'ad1')

    expect(result.score).toBe(53)
    expect(ads).toEqual([])
  })

  it('passes on other errors from the follow-up ad fetch', async () => {
    const gameApi = fakeGameApi()
    const timeout = new GameApiError('TIMEOUT', 'GET /g1/messages timed out')

    gameApi.getAds.mockRejectedValueOnce(timeout)

    await expect(new GameService(gameApi).buyItem('g1', 'hpot')).rejects.toBe(timeout)
  })

  it('passes on a game over from the action itself', async () => {
    const gameApi = fakeGameApi()
    const gameOver = new GameApiError('GAME_OVER', 'POST /g1/solve/ad1 returned 410')

    gameApi.solveAd.mockRejectedValueOnce(gameOver)

    await expect(new GameService(gameApi).solveAd('g1', 'ad1')).rejects.toBe(gameOver)
    expect(gameApi.getAds).not.toHaveBeenCalled()
  })
})
