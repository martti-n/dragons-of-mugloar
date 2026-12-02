import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { checkReputationSchema } from '../schemas/routes'

const checkReputation: FastifyPluginAsyncZod = async (app) => {
  app.post('/games/:gameId/reputation', { schema: checkReputationSchema }, (request) =>
    app.gameApi.investigateReputation(request.params.gameId),
  )
}

export default checkReputation
