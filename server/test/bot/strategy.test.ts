import { describe, expect, it } from 'vitest'
import { chooseAd, choosePurchase, TRAP_STATE } from '../../src/bot/strategy'
import shop from '../fixtures/shop.json'

function ad(probability: string, reward: number) {
  return { adId: `${probability}-${reward}`, message: 'Help', reward, expiresIn: 5, probability }
}

const state = (lives: number, gold: number) => ({ lives, startingLives: 3, gold })

describe('chooseAd', () => {
  it('returns undefined when there are no ads', () => {
    expect(chooseAd([], 0)).toBeUndefined()
  })

  it('picks the recommended ad', () => {
    const trap = { ...ad('Sure thing', 150), message: 'Steal super awesome pot' }

    expect(chooseAd([ad('Impossible', 80), trap, ad('Piece of cake', 40)], 0)?.adId).toBe(
      'Piece of cake-40',
    )
  })

  it('still picks an ad when none is recommended', () => {
    expect(chooseAd([ad('Impossible', 60), ad('Impossible', 80)], 0)).toBeDefined()
  })

  const steal = { ...ad('Sure thing', 200), message: 'Steal pot delivery to Ann Lee' }

  it('takes a steal that keeps State above the trap level', () => {
    expect(chooseAd([steal, ad('Sure thing', 10)], TRAP_STATE + 3)?.adId).toBe(steal.adId)
  })

  it('skips a steal that would bring traps on', () => {
    expect(chooseAd([steal, ad('Sure thing', 10)], TRAP_STATE + 2)?.adId).toBe('Sure thing-10')
  })

  it('takes such a steal when no other ad is left', () => {
    expect(chooseAd([steal], TRAP_STATE + 2)?.adId).toBe(steal.adId)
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
    expect(choosePurchase(state(3, 349), shop, true)).toBeUndefined()
  })

  it('buys the most expensive item, for the most levels per turn', () => {
    expect(choosePurchase(state(3, 350), shop, true)?.cost).toBe(300)
  })

  it('heals before buying items', () => {
    expect(choosePurchase(state(2, 500), shop, true)?.id).toBe('hpot')
  })
})
