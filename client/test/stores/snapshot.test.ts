import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearSnapshot,
  loadSnapshot,
  saveSnapshot,
  STORAGE_KEY,
  type Snapshot,
} from '../../src/stores/snapshot'

const snapshot: Snapshot = {
  game: { gameId: 'g1', lives: 3, gold: 40, level: 1, score: 120, turn: 4 },
  shop: [{ id: 'hpot', name: 'Healing potion', cost: 50, effect: { type: 'lives', amount: 1 } }],
  reputation: { people: 1, state: -2, underworld: 0 },
  reputationCheckedTurn: null,
}

describe('snapshot', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  it('round-trips a saved game', () => {
    saveSnapshot(snapshot)

    expect(loadSnapshot()).toEqual(snapshot)
  })

  it('returns null when nothing is saved', () => {
    expect(loadSnapshot()).toBeNull()
  })

  it('returns null after clearing', () => {
    saveSnapshot(snapshot)
    clearSnapshot()

    expect(loadSnapshot()).toBeNull()
  })

  it('ignores a snapshot saved under an older version key', () => {
    sessionStorage.setItem('mugloar-game', JSON.stringify(snapshot))

    expect(loadSnapshot()).toBeNull()
  })

  it('discards invalid JSON', () => {
    sessionStorage.setItem(STORAGE_KEY, '{')

    expect(loadSnapshot()).toBeNull()
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
  })
})
