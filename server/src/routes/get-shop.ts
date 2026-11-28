import { defineRoute } from '../lib/define-route'
import { getShopSchema } from '../schemas/routes'

export const getShop = defineRoute({
  method: 'GET',
  url: '/games/:gameId/shop',
  schema: getShopSchema,
  handler: (request) => request.server.gameService.getShop(request.params.gameId),
})
