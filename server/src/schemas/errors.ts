import { z } from 'zod'

export const errorCodes = [
  'INVALID_REQUEST',
  'NOT_FOUND',
  'GAME_NOT_FOUND',
  'GAME_OVER',
  'ACTION_UNAVAILABLE',
  'UPSTREAM_TIMEOUT',
  'UPSTREAM_ERROR',
  'INTERNAL_ERROR',
] as const

export type ErrorCode = (typeof errorCodes)[number]

export const errorSchema = z.object({
  code: z.enum(errorCodes),
  message: z.string(),
})

export type ErrorBody = z.infer<typeof errorSchema>

/** Every route can fail, so every route declares the error body for both ranges. */
export const errorResponses = {
  '4xx': errorSchema,
  '5xx': errorSchema,
}
