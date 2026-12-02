import { describe, expect, it } from 'vitest'
import { adValue, evaluateAds, failureCost, isTrap, successRate } from '../../src/game/evaluator'
import { reputationChange } from '../../src/game/reputation'
import type { Ad } from '../../src/schemas/game-api'

function ad(probability: string, reward: number, expiresIn = 5): Ad {
  return {
    adId: `${probability}-${reward}-${expiresIn}`,
    message: 'Help',
    reward,
    expiresIn,
    probability,
  }
}

const trapAd = (probability: string, reward: number): Ad => ({
  ...ad(probability, reward),
  message: 'Steal super awesome diamond pot from the baker',
})

const recommended = (ads: Ad[]) => evaluateAds(ads).find((a) => a.recommended)

describe('successRate', () => {
  it('rates safer labels higher', () => {
    const rate = (label: string) => successRate(ad(label, 50))

    expect(rate('Piece of cake')).toBeGreaterThan(rate('Quite likely'))
    expect(rate('Quite likely')).toBeGreaterThan(rate('Risky'))
    expect(rate('Risky')).toBeGreaterThan(rate('Suicide mission'))
  })

  it('rates Impossible at 0', () => {
    expect(successRate(ad('Impossible', 50))).toBe(0)
  })

  it('rates an unknown label like Risky', () => {
    expect(successRate(ad('Brand new label', 50))).toBe(successRate(ad('Risky', 50)))
  })

  it('rates a trap at 0, whatever its label', () => {
    expect(successRate(trapAd('Sure thing', 50))).toBe(0)
    expect(successRate(trapAd('Gamble', 50))).toBe(0)
  })

  it.each(['Sure thing', 'Piece of cake', 'Walk in the park'])(
    'rates %s the same at any reward',
    (label) => {
      expect(successRate(ad(label, 400))).toBe(successRate(ad(label, 10)))
    },
  )
})

describe('isTrap', () => {
  it.each(['super awesome', 'SUPER  Awesome'])('flags a message with "%s"', (words) => {
    expect(isTrap({ ...ad('Sure thing', 10), message: `Steal ${words} pot` })).toBe(true)
  })

  it('never flags an ad for its reward or label alone', () => {
    expect(isTrap(ad('Sure thing', 400))).toBe(false)
    expect(isTrap(ad('Impossible', 400))).toBe(false)
  })

  it.each(['Help the awesome baker', 'Escort the super chicken'])(
    'does not flag "%s"',
    (message) => {
      expect(isTrap({ ...ad('Sure thing', 10), message })).toBe(false)
    },
  )
})

describe('evaluateAds', () => {
  it('returns an empty list for no ads', () => {
    expect(evaluateAds([])).toEqual([])
  })

  it('prices a failure at a potion plus the best expected reward on the board', () => {
    const ads = [ad('Gamble', 100), ad('Piece of cake', 40), trapAd('Sure thing', 500)]

    expect(failureCost(ads)).toBeCloseTo(50 + 100 * successRate(ad('Gamble', 100)))
  })

  it('values an ad at reward × p minus the failure cost × (1 − p)', () => {
    const gamble = ad('Gamble', 100)
    const p = successRate(gamble)

    expect(adValue(gamble, 120)).toBeCloseTo(100 * p - 120 * (1 - p))
  })

  it('values a risky ad above zero once rewards are high', () => {
    const ads = [ad('Quite likely', 400), ad('Sure thing', 100)]

    expect(adValue(ad('Quite likely', 400), failureCost(ads))).toBeGreaterThan(0)
  })

  it('shows the expected reward, reward × p, keeping the ad', () => {
    const gamble = ad('Gamble', 100)
    const p = successRate(gamble)
    const [evaluated] = evaluateAds([gamble])

    expect(evaluated).toMatchObject({ ...gamble, successRate: p, expectedReward: 100 * p })
  })

  it('adds the reputation effect of a success', () => {
    const steal = { ...ad('Sure thing', 50), message: 'Steal pot delivery to Ann Lee' }
    const [evaluated, unknown] = evaluateAds([steal, ad('Sure thing', 10)])

    expect(evaluated?.reputation).toEqual(reputationChange(steal))
    expect(unknown?.reputation).toBeNull()
  })

  it('keeps the original order', () => {
    const ads = [ad('Risky', 10), ad('Sure thing', 50), ad('Gamble', 30)]

    expect(evaluateAds(ads).map((a) => a.adId)).toEqual(ads.map((a) => a.adId))
  })

  it('recommends exactly one ad, the best expected value', () => {
    const evaluated = evaluateAds([ad('Risky', 10), ad('Sure thing', 50), ad('Gamble', 30)])

    expect(evaluated.filter((a) => a.recommended).map((a) => a.adId)).toEqual([
      ad('Sure thing', 50).adId,
    ])
  })

  it('marks trapped ads', () => {
    const [trapped, safe] = evaluateAds([trapAd('Sure thing', 150), ad('Sure thing', 150)])

    expect(trapped?.trap).toBe(true)
    expect(safe?.trap).toBe(false)
  })

  it('never prefers a trapped safe ad over a modest safe one', () => {
    expect(recommended([trapAd('Sure thing', 150), ad('Piece of cake', 40)])?.probability).toBe(
      'Piece of cake',
    )
  })

  it('never prefers Impossible, whatever its reward', () => {
    expect(recommended([ad('Impossible', 88), ad('Suicide mission', 20)])?.probability).toBe(
      'Suicide mission',
    )
  })

  it('breaks a tie with the sooner expiry', () => {
    expect(recommended([ad('Gamble', 50, 6), ad('Gamble', 50, 2)])?.expiresIn).toBe(2)
  })

  it('still recommends the best ad when every expected value is negative', () => {
    expect(recommended([ad('Impossible', 60), ad('Risky', 20)])?.probability).toBe('Risky')
  })

  it('recommends nothing when every ad is certain to fail', () => {
    expect(recommended([ad('Impossible', 60), trapAd('Sure thing', 150)])).toBeUndefined()
  })
})
