import { defineRoute } from '../lib/define-route'
import { getAdsSchema } from '../schemas/routes'

export const getAds = defineRoute({
  method: 'GET',
  url: '/games/:gameId/ads',
  schema: getAdsSchema,
  handler: (request) => request.server.gameService.getAds(request.params.gameId),
})
