import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { getShopSchema } from '../schemas/routes'

const getShop: FastifyPluginAsyncZod = async (app) => {
  app.get('/games/:gameId/shop', { schema: getShopSchema }, (request) =>
    app.gameService.getShop(request.params.gameId),
  )
}

export default getShop
