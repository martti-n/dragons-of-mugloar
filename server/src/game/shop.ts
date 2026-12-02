import type { ItemEffect, ShopItem } from '../schemas/game-api'

const POTION_ID = 'hpot'

const LEVELS_BY_COST: Record<number, number> = { 100: 1, 300: 2 }

export function itemEffect({ id, cost }: ShopItem): ItemEffect | null {
  if (id === POTION_ID) {
    return { type: 'lives', amount: 1 }
  }

  const levels = LEVELS_BY_COST[cost]

  return levels === undefined ? null : { type: 'levels', amount: levels }
}

export function describeShop(items: ShopItem[]) {
  return items.map((item) => ({ ...item, effect: itemEffect(item) }))
}
