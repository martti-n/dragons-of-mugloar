import { evaluateAds } from '../evaluator'
import { reputationChange } from '../reputation'
import type { Ad, ShopItem } from '../schemas/game-api'

const POTION_ID = 'hpot'
const POTION_RESERVE = 50

/** From this State reputation on, traps fill about half the board. */
export const TRAP_STATE = -10

export interface BotState {
  lives: number
  startingLives: number
  gold: number
}

export function stateChange(ad: Ad) {
  return reputationChange(ad)?.state ?? 0
}

/** Skips ads whose success would bring traps on, unless no other ad is left. */
export function chooseAd(ads: Ad[], state: number) {
  const safe = ads.filter((ad) => state + stateChange(ad) > TRAP_STATE)
  const evaluated = evaluateAds(safe.length > 0 ? safe : ads)

  return evaluated.find((ad) => ad.recommended) ?? evaluated[0]
}

/**
 * Items only raise the level, by 1 per 100 gold, and every purchase takes a turn. Turns run out
 * before gold does, so the most expensive item gives the most levels per turn.
 */
export function choosePurchase(
  { lives, startingLives, gold }: BotState,
  shop: ShopItem[],
  buyItems: boolean,
) {
  const potion = shop.find((item) => item.id === POTION_ID)

  if (potion && lives < startingLives && gold >= potion.cost) {
    return potion
  }

  if (!buyItems) {
    return undefined
  }

  const item = shop.filter((item) => item.id !== POTION_ID).sort((a, b) => b.cost - a.cost)[0]

  return item && item.cost <= gold - POTION_RESERVE ? item : undefined
}
