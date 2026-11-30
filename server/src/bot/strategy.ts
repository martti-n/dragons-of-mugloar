import { evaluateAds } from '../evaluator'
import type { Ad, ShopItem } from '../schemas/game-api'

const POTION_ID = 'hpot'
/** Gold kept back for a potion when buying items. */
const POTION_RESERVE = 50

export interface BotState {
  lives: number
  /** Lives at the start of the game: the bot heals back up to this. */
  startingLives: number
  gold: number
}

export function chooseAd(ads: Ad[]) {
  return evaluateAds(ads).find((ad) => ad.recommended)
}

/**
 * Heals below the starting lives; with `buyItems`, also buys the cheapest item while keeping gold for a
 * potion. Items can be bought again, and the cheapest give the most levels per gold.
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

  return shop
    .filter((item) => item.id !== POTION_ID && item.cost <= gold - POTION_RESERVE)
    .sort((a, b) => a.cost - b.cost)[0]
}
