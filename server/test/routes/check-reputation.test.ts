import { describe, expect, it } from 'vitest'
import { GameApiError } from '../../src/game-api/errors'
import reputation from '../fixtures/reputation.json'
import { buildTestApp, invalidRequest } from '../helpers'

describe('POST /api/games/:gameId/reputation', () => {
  it('returns the reputation from the game', async () => {
    const { app, gameApi } = buildTestApp()
    const response = await app.inject({ method: 'POST', url: '/api/games/g1/reputation' })

    expect(response.statusCode).toBe(200)
    expect(gameApi.investigateReputation).toHaveBeenCalledWith('g1')
    expect(response.json()).toEqual(reputation)
  })

  it('rejects an invalid game ID', async () => {
    const { app, gameApi } = buildTestApp()
    const response = await app.inject({ method: 'POST', url: '/api/games/a.b/reputation' })

    expect(response.statusCode).toBe(400)
    expect(response.json()).toEqual(invalidRequest)
    expect(gameApi.investigateReputation).not.toHaveBeenCalled()
  })

  it('reports a finished game', async () => {
    const { app, gameApi } = buildTestApp()

    gameApi.investigateReputation.mockRejectedValueOnce(new GameApiError('GAME_OVER', 'over'))

    const response = await app.inject({ method: 'POST', url: '/api/games/g1/reputation' })

    expect(response.statusCode).toBe(410)
    expect(response.json()).toEqual({ code: 'GAME_OVER', message: 'Game over' })
  })
})
