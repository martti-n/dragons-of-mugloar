import { z } from 'zod'
import {
  buyResultSchema,
  gameSchema,
  itemEffectSchema,
  rawAdSchema,
  reputationSchema,
  shopItemSchema,
  solveResultSchema,
} from './game-api'

import { errorResponses } from './errors'

const idSchema = z.string().regex(/^[A-Za-z0-9]{1,32}$/)

const gameParamsSchema = z.object({ gameId: idSchema })
const adParamsSchema = gameParamsSchema.extend({ adId: idSchema })
const itemParamsSchema = gameParamsSchema.extend({ itemId: idSchema })

const evaluatedAdSchema = rawAdSchema.omit({ encrypted: true }).extend({
  successRate: z.number(),
  expectedReward: z.number(),
  recommended: z.boolean(),
  trap: z.boolean(),
  reputation: reputationSchema.nullable(),
})

export const startGameSchema = {
  response: { 201: gameSchema, ...errorResponses },
}

export const getAdsSchema = {
  params: gameParamsSchema,
  response: { 200: z.array(evaluatedAdSchema), ...errorResponses },
}

export const getShopSchema = {
  params: gameParamsSchema,
  response: {
    200: z.array(shopItemSchema.extend({ effect: itemEffectSchema.nullable() })),
    ...errorResponses,
  },
}

export const solveAdSchema = {
  params: adParamsSchema,
  response: { 200: solveResultSchema, ...errorResponses },
}

export const buyItemSchema = {
  params: itemParamsSchema,
  response: { 200: buyResultSchema, ...errorResponses },
}

export const checkReputationSchema = {
  params: gameParamsSchema,
  response: { 200: reputationSchema, ...errorResponses },
}
