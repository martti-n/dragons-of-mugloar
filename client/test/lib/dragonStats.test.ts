import { describe, expect, it } from 'vitest'
import { addPurchase, STARTING_STATS } from '../../src/lib/dragonStats'

describe('addPurchase', () => {
  it.each([
    ['cs', 'claws', 1],
    ['ch', 'claws', 2],
    ['gas', 'fuel', 1],
    ['rf', 'fuel', 2],
    ['wax', 'plating', 1],
    ['iron', 'plating', 2],
    ['tricks', 'books', 1],
    ['mtrix', 'books', 2],
    ['wingpot', 'wings', 1],
    ['wingpotmax', 'wings', 2],
  ])('adds %s to %s +%d', (id, key, levels) => {
    expect(addPurchase(STARTING_STATS, id)).toEqual({ ...STARTING_STATS, [key]: levels })
  })

  it('ignores the healing potion and unknown items', () => {
    expect(addPurchase(STARTING_STATS, 'hpot')).toEqual(STARTING_STATS)
    expect(addPurchase(STARTING_STATS, 'nope')).toEqual(STARTING_STATS)
  })

  it('does not change the stats it was given', () => {
    const stats = { ...STARTING_STATS, claws: 3 }

    addPurchase(stats, 'cs')

    expect(stats.claws).toBe(3)
  })
})
