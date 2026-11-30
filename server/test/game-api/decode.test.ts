import { describe, expect, it } from 'vitest'
import { decodeAd } from '../../src/game-api/decode'

describe('decodeAd', () => {
  const ad = { adId: 'abc', message: 'Help', reward: 10, expiresIn: 3, probability: 'Sure thing' }

  it('returns a plain ad as is', () => {
    expect(decodeAd({ ...ad, encrypted: null })).toEqual(ad)
  })

  it('decodes ROT13 ads', () => {
    const encoded = { ...ad, adId: 'nop', message: 'Uryc', probability: 'Fhvpvqr zvffvba' }

    expect(decodeAd({ ...encoded, encrypted: 2 })).toEqual({
      ...ad,
      probability: 'Suicide mission',
    })
  })

  it('drops ads with an unknown encryption', () => {
    expect(decodeAd({ ...ad, encrypted: 9 })).toBeNull()
  })
})
