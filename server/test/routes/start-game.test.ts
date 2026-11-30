import { describe, expect, it } from 'vitest'
import type { Game } from '../../src/schemas/game-api'
import { buildTestApp, invalidRequest } from '../helpers'

describe('POST /api/games', () => {
  it('starts a game and returns it', async () => {
    const { app, gameApi } = buildTestApp()
    const response = await app.inject({ method: 'POST', url: '/api/games' })

    expect(response.statusCode).toBe(201)
    expect(response.json<Game>()).toEqual({
      gameId: 'xBlurabz',
      lives: 3,
      gold: 0,
      level: 0,
      score: 0,
      turn: 0,
    })

    expect(gameApi.getAds).not.toHaveBeenCalled()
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
})
