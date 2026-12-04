import { describe, expect, it } from 'vitest'
import {
  type BotState,
  chooseAd,
  choosePurchase,
  MAX_LEVEL_PER_TURN,
  TRAP_STATE,
} from '../../src/bot/strategy'
import shop from '../fixtures/shop.json'

function ad(probability: string, reward: number) {
  return { adId: `${probability}-${reward}`, message: 'Help', reward, expiresIn: 5, probability }
}

const bot = (state: Partial<BotState>): BotState => ({
  lives: 3,
  startingLives: 3,
  gold: 0,
  level: 0,
  turn: 10,
  bought: {},
  ...state,
})

const items = { buyItems: true }
const potionsOnly = { buyItems: false }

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
    expect(choosePurchase(bot({ lives: 2, gold: 50 }), shop, potionsOnly)?.id).toBe('hpot')
  })

  it('buys nothing below 3 lives without enough gold', () => {
    expect(choosePurchase(bot({ lives: 2, gold: 49 }), shop, items)).toBeUndefined()
  })

  it('buys no items unless asked to', () => {
    expect(choosePurchase(bot({ gold: 500 }), shop, potionsOnly)).toBeUndefined()
  })

  it('keeps 50 gold back for a potion when buying items', () => {
    expect(choosePurchase(bot({ gold: 349 }), shop, items)).toBeUndefined()
  })

  it('buys a 300-gold item, for the most levels per turn', () => {
    expect(choosePurchase(bot({ gold: 350 }), shop, items)?.id).toBe('rf')
  })

  it('rotates rf, iron and mtrix, the one bought fewest times first', () => {
    expect(choosePurchase(bot({ gold: 350, bought: { rf: 1 } }), shop, items)?.id).toBe('iron')
    expect(choosePurchase(bot({ gold: 350, bought: { rf: 2, iron: 1 } }), shop, items)?.id).toBe(
      'mtrix',
    )
  })

  it('never buys claws or wings', () => {
    const bought = { rf: 5, iron: 5, mtrix: 5 }

    expect(choosePurchase(bot({ gold: 350, bought }), shop, items)?.id).toBe('rf')
  })

  it('stops buying items once level is far enough ahead of the turn', () => {
    const turn = 100

    expect(
      choosePurchase(bot({ gold: 350, turn, level: MAX_LEVEL_PER_TURN * turn - 1 }), shop, items)
        ?.id,
    ).toBe('rf')

    expect(
      choosePurchase(bot({ gold: 350, turn, level: MAX_LEVEL_PER_TURN * turn }), shop, items),
    ).toBeUndefined()
  })

  it('still heals when level is far ahead of the turn', () => {
    expect(choosePurchase(bot({ lives: 2, gold: 350, level: 500 }), shop, items)?.id).toBe('hpot')
  })

  it('heals before buying items', () => {
    expect(choosePurchase(bot({ lives: 2, gold: 500 }), shop, items)?.id).toBe('hpot')
  })
})
