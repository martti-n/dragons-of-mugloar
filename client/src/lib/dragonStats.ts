export type StatKey = 'claws' | 'fuel' | 'plating' | 'books' | 'wings'

export type DragonStats = Record<StatKey, number>

interface DragonStat {
  key: StatKey
  label: string
  levelsByItem: Record<string, number>
}

export const DRAGON_STATS: readonly DragonStat[] = [
  { key: 'claws', label: 'Claws', levelsByItem: { cs: 1, ch: 2 } },
  { key: 'fuel', label: 'Fuel', levelsByItem: { gas: 1, rf: 2 } },
  { key: 'plating', label: 'Plating', levelsByItem: { wax: 1, iron: 2 } },
  { key: 'books', label: 'Books', levelsByItem: { tricks: 1, mtrix: 2 } },
  { key: 'wings', label: 'Wings', levelsByItem: { wingpot: 1, wingpotmax: 2 } },
]

export const STARTING_STATS: DragonStats = { claws: 0, fuel: 0, plating: 0, books: 0, wings: 0 }

export function addPurchase(stats: DragonStats, itemId: string): DragonStats {
  for (const { key, levelsByItem } of DRAGON_STATS) {
    const levels = levelsByItem[itemId]

    if (levels !== undefined) {
      return { ...stats, [key]: stats[key] + levels }
    }
  }

  return stats
}
