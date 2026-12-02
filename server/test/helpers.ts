import { onTestFinished, vi } from 'vitest'
import { buildApp } from '../src/app'
import type { GameApi } from '../src/game-api/client'
import buyResult from './fixtures/buy-success.json'
import ads from './fixtures/ads.json'
import shop from './fixtures/shop.json'
import solveResult from './fixtures/solve-success.json'
import reputation from './fixtures/reputation.json'
import game from './fixtures/start.json'

export const invalidRequest = { code: 'INVALID_REQUEST', message: 'Invalid request' }

/** Raw ads on purpose, so route tests prove the serializer strips `encrypted`. */
export function fakeGameApi() {
  return {
    startGame: vi.fn().mockResolvedValue(game),
    getAds: vi.fn().mockResolvedValue(ads),
    getShop: vi.fn().mockResolvedValue(shop),
    solveAd: vi.fn().mockResolvedValue(solveResult),
    buyItem: vi.fn().mockResolvedValue(buyResult),
    investigateReputation: vi.fn().mockResolvedValue(reputation),
  } satisfies GameApi
}

export function buildTestApp() {
  const gameApi = fakeGameApi()
  const app = buildApp({ gameApi })

  onTestFinished(() => app.close())

  return { app, gameApi }
}
