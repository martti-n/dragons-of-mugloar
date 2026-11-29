import type { FastifyPluginAsync } from 'fastify'
import fp from 'fastify-plugin'
import type { GameApi } from '../game-api/client'

declare module 'fastify' {
  interface FastifyInstance {
    gameApi: GameApi
  }
}

/** fastify-plugin skips encapsulation, so the decorator is visible to the routes registered next to it. */
const gameApiPlugin: FastifyPluginAsync<{ gameApi: GameApi }> = async (app, { gameApi }) => {
  app.decorate('gameApi', gameApi)
}

export default fp(gameApiPlugin, { name: 'game-api' })
