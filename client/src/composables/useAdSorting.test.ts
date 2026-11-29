import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import type { Ad } from '../api/types'
import { useAdSorting } from './useAdSorting'

const ad = (adId: string, fields: Partial<Ad>): Ad => ({
  adId,
  message: `Ad ${adId}`,
  reward: 10,
  expiresIn: 5,
  probability: 'Piece of cake',
  successRate: 0.9,
  score: 0,
  recommended: false,
  ...fields,
})

const ads = [
  ad('a', { score: 5, reward: 50, successRate: 0.5, expiresIn: 3 }),
  ad('b', { score: 20, reward: 10, successRate: 0.9, expiresIn: 7 }),
  ad('c', { score: -40, reward: 90, successRate: 0.2, expiresIn: 1 }),
]

const ids = (list: Ad[]) => list.map((item) => item.adId)

describe('useAdSorting', () => {
  it('sorts by best expected value by default', () => {
    const { sortKey, sortedAds } = useAdSorting(ads)

    expect(sortKey.value).toBe('score')
    expect(ids(sortedAds.value)).toEqual(['b', 'a', 'c'])
  })

  it.each([
    ['reward', ['c', 'a', 'b']],
    ['successRate', ['b', 'a', 'c']],
    ['expiresIn', ['c', 'a', 'b']],
  ] as const)('sorts by %s', (key, expected) => {
    const { sortKey, sortedAds } = useAdSorting(ads)

    sortKey.value = key

    expect(ids(sortedAds.value)).toEqual(expected)
  })

  it('breaks ties by sooner expiry', () => {
    const tied = [ad('late', { score: 10, expiresIn: 6 }), ad('soon', { score: 10, expiresIn: 2 })]
    const { sortedAds } = useAdSorting(tied)

    expect(ids(sortedAds.value)).toEqual(['soon', 'late'])
  })

  it('leaves the original list unchanged', () => {
    const original = [...ads]

    expect(useAdSorting(ads).sortedAds.value).toHaveLength(ads.length)

    expect(ads).toEqual(original)
  })

  it('follows changes to the source list', () => {
    const source = ref([ads[0]!])
    const { sortedAds } = useAdSorting(source)

    source.value = [ads[0]!, ads[1]!]

    expect(ids(sortedAds.value)).toEqual(['b', 'a'])
  })
})
