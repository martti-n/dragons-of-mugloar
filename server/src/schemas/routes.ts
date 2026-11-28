import { z } from 'zod'
import {
  buyResultSchema,
  gameSchema,
  rawAdSchema,
  shopItemSchema,
  solveResultSchema,
} from '../game-api/schemas'
import { adParamsSchema, errorResponses, gameParamsSchema, itemParamsSchema } from './common'

// Response bodies reuse the game API schemas: they list only the fields we use, and the
// serializer strips everything else (for example `highScore`).

const evaluatedAdSchema = rawAdSchema.omit({ encrypted: true }).extend({
  successRate: z.number(),
  score: z.number(),
  recommended: z.boolean(),
})

const adsSchema = z.array(evaluatedAdSchema)

export const startGameSchema = {
  response: { 201: z.object({ game: gameSchema, ads: adsSchema }), ...errorResponses },
}

export const getAdsSchema = {
  params: gameParamsSchema,
  response: { 200: adsSchema, ...errorResponses },
}

export const getShopSchema = {
  params: gameParamsSchema,
  response: { 200: z.array(shopItemSchema), ...errorResponses },
}

export const solveAdSchema = {
  params: adParamsSchema,
  response: { 200: z.object({ result: solveResultSchema, ads: adsSchema }), ...errorResponses },
}

export const buyItemSchema = {
  params: itemParamsSchema,
  response: { 200: z.object({ result: buyResultSchema, ads: adsSchema }), ...errorResponses },
}
