import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { evaluateAds } from '../game/evaluator'
import { getAdsSchema } from '../schemas/routes'

const getAds: FastifyPluginAsyncZod = async (app) => {
  app.get('/games/:gameId/ads', { schema: getAdsSchema }, async (request) =>
    evaluateAds(await app.gameApi.getAds(request.params.gameId)),
  )
}

export default getAds
