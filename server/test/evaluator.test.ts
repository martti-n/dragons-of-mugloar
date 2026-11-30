import { describe, expect, it } from 'vitest'
import { evaluateAds, isTrap, LIFE_PENALTY, successRate } from '../src/evaluator'
import type { Ad } from '../src/schemas/game-api'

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

  it.each(['Sure thing', 'Piece of cake', 'Walk in the park'])(
    'treats %s at reward 135 or more as a trap',
    (label) => {
      expect(successRate(ad(label, 134))).toBeGreaterThan(0.9)
      expect(successRate(ad(label, 135))).toBe(0)
    },
  )

  it('applies no trap to other labels', () => {
    expect(successRate(ad('Quite likely', 150))).toBe(successRate(ad('Quite likely', 50)))
  })
})

describe('isTrap', () => {
  it('flags a safe label at reward 135 or more', () => {
    expect(isTrap(ad('Sure thing', 134))).toBe(false)
    expect(isTrap(ad('Sure thing', 135))).toBe(true)
  })

  it('never flags other labels', () => {
    expect(isTrap(ad('Quite likely', 150))).toBe(false)
    expect(isTrap(ad('Impossible', 150))).toBe(false)
  })
})

describe('evaluateAds', () => {
  it('returns an empty list for no ads', () => {
    expect(evaluateAds([])).toEqual([])
  })

  it('values an ad at reward × p minus the life penalty × (1 − p), keeping the ad', () => {
    const gamble = ad('Gamble', 100)
    const p = successRate(gamble)
    const [evaluated] = evaluateAds([gamble])

    expect(evaluated).toMatchObject({ ...gamble, successRate: p })
    expect(evaluated?.expectedValue).toBeCloseTo(100 * p - LIFE_PENALTY * (1 - p))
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
    const [trapped, safe] = evaluateAds([ad('Sure thing', 150), ad('Sure thing', 50)])

    expect(trapped?.trap).toBe(true)
    expect(safe?.trap).toBe(false)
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

  it('still recommends the best ad when every expected value is negative', () => {
    expect(recommended([ad('Impossible', 60), ad('Risky', 20)])?.probability).toBe('Risky')
  })

  it('recommends nothing when every ad is certain to fail', () => {
    expect(recommended([ad('Impossible', 60), ad('Sure thing', 150)])).toBeUndefined()
  })
})
