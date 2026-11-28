import type { Ad } from './game-api/schemas'

/** Measured success rate per `probability` label, rounded (safe labels: below the trap reward). */
const SUCCESS_RATES: Record<string, number> = {
  'Sure thing': 1,
  'Piece of cake': 0.97,
  'Walk in the park': 0.91,
  'Quite likely': 0.71,
  Gamble: 0.66,
  'Hmmm....': 0.65,
  Risky: 0.38,
  'Rather detrimental': 0.37,
  'Playing with fire': 0.19,
  'Suicide mission': 0.04,
  Impossible: 0,
}

/** An unknown label is treated like Risky. */
const UNKNOWN_LABEL_RATE = 0.38

/** Safe labels never succeeded at or above this reward: a high reward on an easy-sounding ad is a trap. */
const TRAP_LABELS = new Set(['Sure thing', 'Piece of cake', 'Walk in the park'])
const TRAP_REWARD = 135

/**
 * What a lost life costs, in score. Well above a potion's 50 gold: there is no turn limit, so a slower
 * game costs little, while losing the last life ends it.
 */
export const LIFE_PENALTY = 300

export interface EvaluatedAd extends Ad {
  successRate: number
  score: number
  recommended: boolean
}

export function successRate({ probability, reward }: Ad) {
  if (TRAP_LABELS.has(probability) && reward >= TRAP_REWARD) {
    return 0
  }

  return SUCCESS_RATES[probability] ?? UNKNOWN_LABEL_RATE
}

/** Scores every ad and marks the best one as recommended (ties go to the sooner expiry). Keeps the order. */
export function evaluateAds(ads: Ad[]): EvaluatedAd[] {
  const evaluated = ads.map((ad) => {
    const p = successRate(ad)

    return {
      ...ad,
      successRate: p,
      score: ad.reward * p - LIFE_PENALTY * (1 - p),
      recommended: false,
    }
  })

  const best = [...evaluated].sort((a, b) => b.score - a.score || a.expiresIn - b.expiresIn)[0]

  return evaluated.map((ad) => (ad === best ? { ...ad, recommended: true } : ad))
}
