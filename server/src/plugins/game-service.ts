import type { FastifyPluginAsync } from 'fastify'
import fp from 'fastify-plugin'
import type { GameApi } from '../game-api/client'
import { GameService } from '../game-service'

declare module 'fastify' {
  interface FastifyInstance {
    gameService: GameService
  }
}

/** fastify-plugin skips encapsulation, so the decorator is visible to the routes registered next to it. */
const gameServicePlugin: FastifyPluginAsync<{ gameApi: GameApi }> = async (app, { gameApi }) => {
  app.decorate('gameService', new GameService(gameApi))
}

export default fp(gameServicePlugin, { name: 'game-service' })
