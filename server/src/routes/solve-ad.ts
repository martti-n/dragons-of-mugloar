import { defineRoute } from '../lib/define-route'
import { solveAdSchema } from '../schemas/routes'

export const solveAd = defineRoute({
  method: 'POST',
  url: '/games/:gameId/ads/:adId/solve',
  schema: solveAdSchema,
  handler: (request) => {
    const { gameId, adId } = request.params

    return request.server.gameService.solveAd(gameId, adId)
  },
})
