import { isTrap } from './evaluator'
import type { Ad, Reputation } from '../schemas/game-api'

const effect = (people: number, state: number, underworld: number) => ({
  people,
  state,
  underworld,
})

/**
 * Reputation change after a successful solve, by the ad's wording. Measured by checking reputation
 * after single solves and checked against 568 readings; a failed solve changes nothing. The first
 * match wins, so "delivery to" steals come before other steals.
 */
const EFFECTS: { pattern: RegExp; effect: Reputation }[] = [
  { pattern: /^Steal .* delivery to /, effect: effect(1, -2, 0) },
  { pattern: /^Steal .* from /, effect: effect(1, -1, 0) },
  { pattern: /^Infiltrate /, effect: effect(0, 2, -1) },
  { pattern: /^Investigate /, effect: effect(-0.1, 1, 0) },
  { pattern: /advertisement campaign|biographical novel/, effect: effect(1, 0, 0) },
  { pattern: /transport a magic/, effect: effect(0.3, 0, 0) },
  { pattern: /reach an agreement/, effect: effect(0.2, 0, 0) },
  {
    pattern: /^Escort |^Rescue |to fix their|to clean their|sell an unordinary/,
    effect: effect(0.1, 0, 0),
  },
  { pattern: /^Help defending /, effect: effect(0, 0, 0) },
]

/** Null for an ad type whose effect was not measured. */
export function reputationChange(ad: Ad): Reputation | null {
  /** A trap always fails, and so never changes reputation, even when it reads like a steal. */
  if (isTrap(ad)) {
    return effect(0, 0, 0)
  }

  const match = EFFECTS.find(({ pattern }) => pattern.test(ad.message))

  return match ? { ...match.effect } : null
}
