import type { Game, Reputation, ShopItem } from '../api/types'
import type { DragonStats } from '../lib/dragonStats'

export interface Snapshot {
  game: Game
  shop: ShopItem[]
  reputation: Reputation
  reputationCheckedTurn: number | null
  stats?: DragonStats
}

export const STORAGE_KEY = 'mugloar-game-v1'

export function saveSnapshot(snapshot: Snapshot) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
}

export function clearSnapshot() {
  sessionStorage.removeItem(STORAGE_KEY)
}

export function loadSnapshot(): Snapshot | null {
  const stored = sessionStorage.getItem(STORAGE_KEY)

  if (stored === null) {
    return null
  }

  try {
    return JSON.parse(stored) as Snapshot
  } catch {
    clearSnapshot()

    return null
  }
}
