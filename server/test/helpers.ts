import { onTestFinished, vi } from 'vitest'
import { buildApp } from '../src/app'
import type { GameApi } from '../src/game-api/client'
import buyResult from './fixtures/buy-success.json'
import ads from './fixtures/ads.json'
import shop from './fixtures/shop.json'
import solveResult from './fixtures/solve-success.json'
import game from './fixtures/start.json'

/** A game API that answers every call with a recorded fixture (raw ads, so the serializer must strip `encrypted`). */
export function fakeGameApi() {
  return {
    startGame: vi.fn().mockResolvedValue(game),
    getAds: vi.fn().mockResolvedValue(ads),
    getShop: vi.fn().mockResolvedValue(shop),
    solveAd: vi.fn().mockResolvedValue(solveResult),
    buyItem: vi.fn().mockResolvedValue(buyResult),
  } satisfies GameApi
}

/** Builds the app with a fake game API, closed when the current test finishes. */
export function buildTestApp() {
  const gameApi = fakeGameApi()
  const app = buildApp({ gameApi })

  onTestFinished(() => app.close())

  return { app, gameApi }
}
