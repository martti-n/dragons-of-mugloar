import { describe, expect, it } from 'vitest'
import { chooseAd, choosePurchase } from '../../src/bot/strategy'
import shop from '../fixtures/shop.json'

function ad(probability: string, reward: number) {
  return { adId: `${probability}-${reward}`, message: 'Help', reward, expiresIn: 5, probability }
}

const state = (lives: number, gold: number) => ({ lives, startingLives: 3, gold })

describe('chooseAd', () => {
  it('returns undefined when there are no ads', () => {
    expect(chooseAd([])).toBeUndefined()
  })

  it('picks the recommended ad', () => {
    const trap = { ...ad('Sure thing', 150), message: 'Steal super awesome pot' }

    expect(chooseAd([ad('Impossible', 80), trap, ad('Piece of cake', 40)])?.adId).toBe(
      'Piece of cake-40',
    )
  })

  it('still picks an ad when none is recommended', () => {
    expect(chooseAd([ad('Impossible', 60), ad('Impossible', 80)])).toBeDefined()
  })
})

describe('choosePurchase', () => {
  it('buys a potion below 3 lives when gold covers it', () => {
    expect(choosePurchase(state(2, 50), shop, false)?.id).toBe('hpot')
  })

  it('buys nothing below 3 lives without enough gold', () => {
    expect(choosePurchase(state(2, 49), shop, true)).toBeUndefined()
  })

  it('buys no items unless asked to', () => {
    expect(choosePurchase(state(3, 500), shop, false)).toBeUndefined()
  })

  it('keeps 50 gold back for a potion when buying items', () => {
    expect(choosePurchase(state(3, 149), shop, true)).toBeUndefined()
  })

  it('buys the cheapest item', () => {
    expect(choosePurchase(state(3, 500), shop, true)?.cost).toBe(100)
  })

  it('heals before buying items', () => {
    expect(choosePurchase(state(2, 500), shop, true)?.id).toBe('hpot')
  })
})
