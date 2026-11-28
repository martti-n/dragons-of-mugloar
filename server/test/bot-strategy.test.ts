import { describe, expect, it } from 'vitest'
import { chooseAd, choosePurchase } from '../src/bot/strategy'
import shop from './fixtures/shop.json'

function ad(probability: string, reward: number) {
  return { adId: `${probability}-${reward}`, message: 'Help', reward, expiresIn: 5, probability }
}

const none = new Set<string>()

describe('chooseAd', () => {
  it('returns undefined when there are no ads', () => {
    expect(chooseAd([])).toBeUndefined()
  })

  it('picks the recommended ad', () => {
    expect(
      chooseAd([ad('Impossible', 80), ad('Sure thing', 150), ad('Piece of cake', 40)])?.adId,
    ).toBe('Piece of cake-40')
  })
})

describe('choosePurchase', () => {
  it('buys a potion below 3 lives when gold covers it', () => {
    expect(choosePurchase({ lives: 2, gold: 50, owned: none }, shop, false)?.id).toBe('hpot')
  })

  it('buys nothing below 3 lives without enough gold', () => {
    expect(choosePurchase({ lives: 2, gold: 49, owned: none }, shop, true)).toBeUndefined()
  })

  it('buys no items unless asked to', () => {
    expect(choosePurchase({ lives: 3, gold: 500, owned: none }, shop, false)).toBeUndefined()
  })

  it('keeps 50 gold back for a potion when buying items', () => {
    expect(choosePurchase({ lives: 3, gold: 149, owned: none }, shop, true)).toBeUndefined()
  })

  it('buys the cheapest item not owned yet', () => {
    expect(choosePurchase({ lives: 3, gold: 150, owned: none }, shop, true)?.id).toBe('cs')
    expect(choosePurchase({ lives: 3, gold: 150, owned: new Set(['cs']) }, shop, true)?.id).toBe(
      'gas',
    )
  })

  it('heals before buying items', () => {
    expect(choosePurchase({ lives: 2, gold: 500, owned: none }, shop, true)?.id).toBe('hpot')
  })
})
