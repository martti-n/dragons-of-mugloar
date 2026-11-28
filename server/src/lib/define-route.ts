import type {
  ContextConfigDefault,
  FastifySchema,
  RawReplyDefaultExpression,
  RawRequestDefaultExpression,
  RawServerDefault,
  RouteGenericInterface,
  RouteOptions,
} from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'

type ZodRoute<Schema extends FastifySchema> = RouteOptions<
  RawServerDefault,
  RawRequestDefaultExpression,
  RawReplyDefaultExpression,
  RouteGenericInterface,
  ContextConfigDefault,
  Schema,
  ZodTypeProvider
>

/**
 * Returns the route unchanged. It exists only for types: a route object defined outside `app.route()`
 * does not get the Zod type provider, so `params` and the reply would be untyped without it.
 */
export function defineRoute<Schema extends FastifySchema>(route: ZodRoute<Schema>) {
  return route
}
