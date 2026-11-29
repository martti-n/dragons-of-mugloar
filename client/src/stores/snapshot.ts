import type { Game, ShopItem } from '../api/types'

// The game API cannot report a game's state, so the last known state is kept per tab to survive a reload.

export interface Snapshot {
  game: Game
  shop: ShopItem[]
}

const STORAGE_KEY = 'mugloar-game'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const isGame = (value: unknown): value is Game =>
  isRecord(value) &&
  typeof value.gameId === 'string' &&
  ['lives', 'gold', 'level', 'score', 'turn'].every((field) => typeof value[field] === 'number')

const isShopItem = (value: unknown): value is ShopItem =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.name === 'string' &&
  typeof value.cost === 'number'

const isSnapshot = (value: unknown): value is Snapshot =>
  isRecord(value) && isGame(value.game) && Array.isArray(value.shop) && value.shop.every(isShopItem)

export function saveSnapshot(snapshot: Snapshot) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
}

export function clearSnapshot() {
  sessionStorage.removeItem(STORAGE_KEY)
}

/** Returns the saved game, or null. A snapshot that does not match the current shape is discarded. */
export function loadSnapshot(): Snapshot | null {
  const stored = sessionStorage.getItem(STORAGE_KEY)

  if (stored === null) return null

  try {
    const parsed: unknown = JSON.parse(stored)

    if (isSnapshot(parsed)) return parsed
  } catch {
    // Invalid JSON is handled like any other unusable snapshot.
  }

  clearSnapshot()

  return null
}
