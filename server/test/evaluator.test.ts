import { describe, expect, it } from 'vitest'
import { evaluateAds, LIFE_PENALTY, successRate } from '../src/evaluator'
import type { Ad } from '../src/game-api/schemas'

function ad(probability: string, reward: number, expiresIn = 5): Ad {
  return {
    adId: `${probability}-${reward}-${expiresIn}`,
    message: 'Help',
    reward,
    expiresIn,
    probability,
  }
}

const recommended = (ads: Ad[]) => evaluateAds(ads).find((a) => a.recommended)

describe('successRate', () => {
  it.each([
    ['Sure thing', 1],
    ['Piece of cake', 0.97],
    ['Walk in the park', 0.91],
    ['Quite likely', 0.71],
    ['Gamble', 0.66],
    ['Hmmm....', 0.65],
    ['Risky', 0.38],
    ['Rather detrimental', 0.37],
    ['Playing with fire', 0.19],
    ['Suicide mission', 0.04],
    ['Impossible', 0],
  ])('rates %s at %d', (label, rate) => {
    expect(successRate(ad(label, 50))).toBe(rate)
  })

  it('rates an unknown label like Risky', () => {
    expect(successRate(ad('Brand new label', 50))).toBe(0.38)
  })

  it.each(['Sure thing', 'Piece of cake', 'Walk in the park'])(
    'treats %s at reward 135 or more as a trap',
    (label) => {
      expect(successRate(ad(label, 134))).toBeGreaterThan(0.9)
      expect(successRate(ad(label, 135))).toBe(0)
    },
  )

  it('applies no trap to other labels', () => {
    expect(successRate(ad('Quite likely', 150))).toBe(0.71)
  })
})

describe('evaluateAds', () => {
  it('returns an empty list for no ads', () => {
    expect(evaluateAds([])).toEqual([])
  })

  it('scores reward × p minus the life penalty × (1 − p), keeping the ad', () => {
    const [evaluated] = evaluateAds([ad('Gamble', 100)])

    expect(evaluated).toMatchObject({ ...ad('Gamble', 100), successRate: 0.66 })
    expect(evaluated?.score).toBeCloseTo(100 * 0.66 - LIFE_PENALTY * 0.34)
  })

  it('keeps the original order', () => {
    const ads = [ad('Risky', 10), ad('Sure thing', 50), ad('Gamble', 30)]

    expect(evaluateAds(ads).map((a) => a.adId)).toEqual(ads.map((a) => a.adId))
  })

  it('recommends exactly one ad, the best score', () => {
    const evaluated = evaluateAds([ad('Risky', 10), ad('Sure thing', 50), ad('Gamble', 30)])

    expect(evaluated.filter((a) => a.recommended).map((a) => a.adId)).toEqual([
      ad('Sure thing', 50).adId,
    ])
  })

  it('never prefers a trapped safe ad over a modest safe one', () => {
    expect(recommended([ad('Sure thing', 150), ad('Piece of cake', 40)])?.probability).toBe(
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

  it('still recommends the best ad when every score is negative', () => {
    expect(recommended([ad('Impossible', 60), ad('Risky', 20)])?.probability).toBe('Risky')
  })
})
