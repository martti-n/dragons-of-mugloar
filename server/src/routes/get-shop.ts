import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { getShopSchema } from '../schemas/routes'
import { describeShop } from '../shop'

const getShop: FastifyPluginAsyncZod = async (app) => {
  app.get('/games/:gameId/shop', { schema: getShopSchema }, async (request) =>
    describeShop(await app.gameApi.getShop(request.params.gameId)),
  )
}

export default getShop
