import { evaluateAds } from '../game/evaluator'
import { reputationChange } from '../game/reputation'
import type { Ad, ShopItem } from '../schemas/game-api'

const POTION_ID = 'hpot'
const POTION_RESERVE = 50

const ITEMS = ['ch', 'rf', 'iron', 'mtrix', 'wingpotmax']

/** From this State reputation on, traps fill about half the board. */
export const TRAP_STATE = -10

export interface BotOptions {
  buyItems: boolean
  maxTurns?: number
}

export interface BotState {
  lives: number
  startingLives: number
  gold: number
  bought: Record<string, number>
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
 * A 100-gold item gives 1 level and a 300-gold item 2, and every purchase takes a turn. Turns run
 * out before gold does, so the bot buys the 300-gold items, for the most levels per turn. It rotates them, the
 * one bought fewest times first: buying one item over and over leaves the board without easy ads
 * from about turn 50, while rotating keeps them coming.
 */
export function choosePurchase(
  { lives, startingLives, gold, bought }: BotState,
  shop: ShopItem[],
  { buyItems }: BotOptions,
) {
  const potion = shop.find((item) => item.id === POTION_ID)

  if (potion && lives < startingLives && gold >= potion.cost) {
    return potion
  }

  if (!buyItems) {
    return undefined
  }

  const item = leastBought(
    shop.filter((item) => ITEMS.includes(item.id)),
    bought,
  )

  return item && item.cost <= gold - POTION_RESERVE ? item : undefined
}

function leastBought(items: ShopItem[], bought: BotState['bought']) {
  const timesBought = (item: ShopItem) => bought[item.id] ?? 0

  return items.toSorted((a, b) => timesBought(a) - timesBought(b))[0]
}
