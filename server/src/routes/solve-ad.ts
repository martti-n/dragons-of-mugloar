import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { solveAdSchema } from '../schemas/routes'

const solveAd: FastifyPluginAsyncZod = async (app) => {
  app.post('/games/:gameId/ads/:adId/solve', { schema: solveAdSchema }, (request) => {
    const { gameId, adId } = request.params

    return app.gameService.solveAd(gameId, adId)
  })
}

export default solveAd
