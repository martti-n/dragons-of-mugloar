import { defineRoute } from '../lib/define-route'
import { startGameSchema } from '../schemas/routes'

export const startGame = defineRoute({
  method: 'POST',
  url: '/games',
  schema: startGameSchema,
  handler: async (request, reply) => {
    const body = await request.server.gameService.startGame()

    return reply.code(201).send(body)
  },
})
