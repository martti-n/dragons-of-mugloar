import { buildApp } from './app'
import { config } from './config'
import { GameApiClient } from './game-api/client'

const gameApi = new GameApiClient({
  baseUrl: config.GAME_API_URL,
  timeoutMs: config.GAME_API_TIMEOUT_MS,
})

const app = buildApp({ gameApi, logger: true })

await app.listen({ port: config.PORT })
