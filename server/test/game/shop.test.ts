import { describe, expect, it } from 'vitest'
import { itemEffect } from '../../src/game/shop'

describe('itemEffect', () => {
  it('gives a healing potion one life', () => {
    expect(itemEffect({ id: 'hpot', name: 'Healing potion', cost: 50 })).toEqual({
      type: 'lives',
      amount: 1,
    })
  })

  it('gives a 100-gold item one level', () => {
    expect(itemEffect({ id: 'cs', name: 'Claw Sharpening', cost: 100 })).toEqual({
      type: 'levels',
      amount: 1,
    })
  })

  it('gives a 300-gold item two levels', () => {
    expect(itemEffect({ id: 'ch', name: 'Claw Honing', cost: 300 })).toEqual({
      type: 'levels',
      amount: 2,
    })
  })

  it('goes by price for an item it does not know', () => {
    expect(itemEffect({ id: 'new', name: 'New item', cost: 100 })).toEqual({
      type: 'levels',
      amount: 1,
    })
  })

  it('returns null for a price it does not know', () => {
    expect(itemEffect({ id: 'odd', name: 'Odd item', cost: 70 })).toBeNull()
  })
})
