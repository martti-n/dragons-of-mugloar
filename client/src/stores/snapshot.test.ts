import { beforeEach, describe, expect, it } from 'vitest'
import { clearSnapshot, loadSnapshot, saveSnapshot, type Snapshot } from './snapshot'

const snapshot: Snapshot = {
  game: { gameId: 'g1', lives: 3, gold: 40, level: 1, score: 120, turn: 4 },
  shop: [{ id: 'hpot', name: 'Healing potion', cost: 50 }],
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

  it.each([
    ['invalid JSON', '{'],
    [
      'a game with a wrong field type',
      JSON.stringify({ ...snapshot, game: { ...snapshot.game, gold: '40' } }),
    ],
    ['a missing shop', JSON.stringify({ game: snapshot.game })],
    ['a malformed shop item', JSON.stringify({ ...snapshot, shop: [{ id: 'hpot' }] })],
  ])('discards %s', (_, stored) => {
    sessionStorage.setItem('mugloar-game', stored)

    expect(loadSnapshot()).toBeNull()
    expect(sessionStorage.getItem('mugloar-game')).toBeNull()
  })
})
