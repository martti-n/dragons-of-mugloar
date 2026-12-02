import { z } from 'zod'

export const gameSchema = z.object({
  gameId: z.string(),
  lives: z.number(),
  gold: z.number(),
  level: z.number(),
  score: z.number(),
  turn: z.number(),
})

export const rawAdSchema = z.object({
  adId: z.string(),
  message: z.string(),
  reward: z.number(),
  expiresIn: z.number(),
  encrypted: z.number().nullable().default(null),
  probability: z.string(),
})

export const solveResultSchema = z.object({
  success: z.boolean(),
  lives: z.number(),
  gold: z.number(),
  score: z.number(),
  turn: z.number(),
  message: z.string(),
})

export const shopItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  cost: z.number(),
})

export const itemEffectSchema = z.object({
  type: z.enum(['lives', 'levels']),
  amount: z.number(),
})

export const buyResultSchema = z.object({
  shoppingSuccess: z.boolean(),
  gold: z.number(),
  lives: z.number(),
  level: z.number(),
  turn: z.number(),
})

export const reputationSchema = z.object({
  people: z.number(),
  state: z.number(),
  underworld: z.number(),
})

export type Game = z.infer<typeof gameSchema>
export type RawAd = z.infer<typeof rawAdSchema>
export type Ad = Omit<RawAd, 'encrypted'>
export type SolveResult = z.infer<typeof solveResultSchema>
export type ShopItem = z.infer<typeof shopItemSchema>
export type ItemEffect = z.infer<typeof itemEffectSchema>
export type BuyResult = z.infer<typeof buyResultSchema>
export type Reputation = z.infer<typeof reputationSchema>
