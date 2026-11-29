import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { startGameSchema } from '../schemas/routes'

const startGame: FastifyPluginAsyncZod = async (app) => {
  app.post('/games', { schema: startGameSchema }, async (_request, reply) => {
    const game = await app.gameApi.startGame()

    return reply.code(201).send(game)
  })
}

export default startGame
