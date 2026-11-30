import { z } from 'zod'

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  GAME_API_URL: z.url().default('https://dragonsofmugloar.com/api/v2'),
  GAME_API_TIMEOUT_MS: z.coerce.number().int().positive().default(10000),
})

export const config = envSchema.parse(process.env)
