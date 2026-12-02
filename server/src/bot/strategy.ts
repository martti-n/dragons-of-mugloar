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

/** Items can be bought again, and the cheapest give the most levels per gold. */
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

  return shop
    .filter((item) => item.id !== POTION_ID && item.cost <= gold - POTION_RESERVE)
    .sort((a, b) => a.cost - b.cost)[0]
}
