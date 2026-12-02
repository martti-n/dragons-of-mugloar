import { reputationChange } from './reputation'
import type { Ad, Reputation } from '../schemas/game-api'

const RISKY_RATE = 0.41

/** Measured success rate per label, rounded */
const SUCCESS_RATES: Record<string, number> = {
  'Sure thing': 1,
  'Piece of cake': 0.96,
  'Walk in the park': 0.86,
  'Quite likely': 0.77,
  Gamble: 0.52,
  'Hmmm....': 0.65,
  Risky: RISKY_RATE,
  'Rather detrimental': 0.38,
  'Playing with fire': 0.24,
  'Suicide mission': 0.06,
  Impossible: 0,
}

/**
 * Ads with this wording failed every time they were tried, despite an easy label. Reward cannot
 * tell them apart: ordinary rewards grow during a game until they overlap with the traps'.
 */
const TRAP_MESSAGE = /super\s+awesome/i

/** Lives have no cap, so a lost life is bought back with one potion. */
const POTION_COST = 50

export interface EvaluatedAd extends Ad {
  successRate: number
  expectedReward: number
  recommended: boolean
  trap: boolean
  reputation: Reputation | null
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

/**
 * What a failure costs: a potion, plus the turn spent buying it, valued at what the best ad on the
 * board is expected to earn. Rewards grow with level, so the board prices that turn without knowing
 * the level.
 */
export function failureCost(ads: Ad[]) {
  return POTION_COST + Math.max(0, ...ads.map((ad) => ad.reward * successRate(ad)))
}

/**
 * Ranks ads for the recommendation: the expected reward minus the failure cost × (1 − p). Internal
 * only; the player sees the expected reward and decides on the risk.
 */
export function adValue(ad: Ad, cost: number) {
  const p = successRate(ad)

  return ad.reward * p - cost * (1 - p)
}

export function evaluateAds(ads: Ad[]): EvaluatedAd[] {
  const cost = failureCost(ads)
  const best = ads.toSorted(
    (a, b) => adValue(b, cost) - adValue(a, cost) || a.expiresIn - b.expiresIn,
  )[0]

  return ads.map((ad) => {
    const p = successRate(ad)

    return {
      ...ad,
      successRate: p,
      expectedReward: ad.reward * p,
      recommended: ad === best && p > 0,
      trap: isTrap(ad),
      reputation: reputationChange(ad),
    }
  })
}
