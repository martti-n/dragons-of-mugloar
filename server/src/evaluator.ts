import type { Ad } from './schemas/game-api'

const RISKY_RATE = 0.38

/** Measured success rate per label, rounded */
const SUCCESS_RATES: Record<string, number> = {
  'Sure thing': 1,
  'Piece of cake': 0.97,
  'Walk in the park': 0.91,
  'Quite likely': 0.71,
  Gamble: 0.66,
  'Hmmm....': 0.65,
  Risky: RISKY_RATE,
  'Rather detrimental': 0.37,
  'Playing with fire': 0.19,
  'Suicide mission': 0.04,
  Impossible: 0,
}

/**
 * Ads with this wording failed every time they were tried, despite an easy label. Reward cannot
 * tell them apart: ordinary rewards grow during a game until they overlap with the traps'.
 */
const TRAP_MESSAGE = /super\s+awesome/i

/**
 * What a lost life costs, in score. Well above a potion's 50 gold: the game has no turn limit,
 * so a slower game costs little, while losing the last life ends it.
 */
export const LIFE_PENALTY = 300

export interface EvaluatedAd extends Ad {
  successRate: number
  expectedValue: number
  recommended: boolean
  trap: boolean
}

export function isTrap({ message }: Ad) {
  return TRAP_MESSAGE.test(message)
}

export function successRate(ad: Ad) {
  if (isTrap(ad)) {
    return 0
  }

  return SUCCESS_RATES[ad.probability] ?? RISKY_RATE
}

export function evaluateAds(ads: Ad[], lifePenalty = LIFE_PENALTY): EvaluatedAd[] {
  const evaluated = ads.map((ad) => {
    const p = successRate(ad)

    return {
      ...ad,
      successRate: p,
      expectedValue: ad.reward * p - lifePenalty * (1 - p),
      recommended: false,
      trap: isTrap(ad),
    }
  })

  const best = evaluated.toSorted(
    (a, b) => b.expectedValue - a.expectedValue || a.expiresIn - b.expiresIn,
  )[0]

  return evaluated.map((ad) =>
    ad === best && ad.successRate > 0 ? { ...ad, recommended: true } : ad,
  )
}
