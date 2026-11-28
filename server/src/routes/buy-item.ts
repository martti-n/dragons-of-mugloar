import { defineRoute } from '../lib/define-route'
import { buyItemSchema } from '../schemas/routes'

export const buyItem = defineRoute({
  method: 'POST',
  url: '/games/:gameId/shop/:itemId/buy',
  schema: buyItemSchema,
  handler: (request) => {
    const { gameId, itemId } = request.params

    return request.server.gameService.buyItem(gameId, itemId)
  },
})
