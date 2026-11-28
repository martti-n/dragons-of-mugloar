import { evaluateAds } from '../evaluator'
import type { Ad, ShopItem } from '../game-api/schemas'

const POTION_ID = 'hpot'
const FULL_LIVES = 3
/** Gold kept back for a potion when buying items. */
const POTION_RESERVE = 50

export interface BotState {
  lives: number
  gold: number
  owned: ReadonlySet<string>
}

export function chooseAd(ads: Ad[]) {
  return evaluateAds(ads).find((ad) => ad.recommended)
}

/** Heals below full lives; with `buyItems`, also buys each item once while keeping gold for a potion. */
export function choosePurchase(
  { lives, gold, owned }: BotState,
  shop: ShopItem[],
  buyItems: boolean,
) {
  const potion = shop.find((item) => item.id === POTION_ID)

  if (potion && lives < FULL_LIVES && gold >= potion.cost) {
    return potion
  }

  if (!buyItems) {
    return undefined
  }

  return shop
    .filter((item) => item.id !== POTION_ID && !owned.has(item.id))
    .filter((item) => item.cost <= gold - POTION_RESERVE)
    .sort((a, b) => a.cost - b.cost)[0]
}
