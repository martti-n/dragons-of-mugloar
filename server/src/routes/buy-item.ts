import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { buyItemSchema } from '../schemas/routes'

const buyItem: FastifyPluginAsyncZod = async (app) => {
  app.post('/games/:gameId/shop/:itemId/buy', { schema: buyItemSchema }, (request) => {
    const { gameId, itemId } = request.params

    return app.gameService.buyItem(gameId, itemId)
  })
}

export default buyItem
