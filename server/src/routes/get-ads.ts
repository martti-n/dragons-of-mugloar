import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { getAdsSchema } from '../schemas/routes'

const getAds: FastifyPluginAsyncZod = async (app) => {
  app.get('/games/:gameId/ads', { schema: getAdsSchema }, (request) =>
    app.gameService.getAds(request.params.gameId),
  )
}

export default getAds
