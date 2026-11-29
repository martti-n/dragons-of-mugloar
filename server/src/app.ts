import Fastify, { type FastifyServerOptions } from 'fastify'
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'
import { errorHandler, notFoundHandler } from './error-handler'
import type { GameApi } from './game-api/client'
import gameApiPlugin from './plugins/game-api'
import routes from './routes'

export interface AppOptions extends FastifyServerOptions {
  gameApi: GameApi
}

export function buildApp({ gameApi, ...options }: AppOptions) {
  const app = Fastify({
    ...options,
    // A malformed URL fails before routing, so it never reaches setErrorHandler without `frameworkErrors`.
    frameworkErrors: errorHandler,
  })
    .withTypeProvider<ZodTypeProvider>()
    .setValidatorCompiler(validatorCompiler)
    .setSerializerCompiler(serializerCompiler)
    .setErrorHandler(errorHandler)
    .setNotFoundHandler(notFoundHandler)
    .register(gameApiPlugin, { gameApi })
    .register(routes, { prefix: '/api' })

  return app
}
