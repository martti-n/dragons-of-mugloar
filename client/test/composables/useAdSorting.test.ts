import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import type { Ad } from '../../src/api/types'
import { useAdSorting } from '../../src/composables/useAdSorting'

const ad = (adId: string, fields: Partial<Ad>): Ad => ({
  adId,
  message: `Ad ${adId}`,
  reward: 10,
  expiresIn: 5,
  probability: 'Piece of cake',
  successRate: 0.9,
  expectedValue: 0,
  recommended: false,
  trap: false,
  reputation: null,
  ...fields,
})

const ads = [
  ad('a', { reward: 50, successRate: 0.5, expiresIn: 3 }),
  ad('b', { reward: 10, successRate: 0.9, expiresIn: 7 }),
  ad('c', { reward: 90, successRate: 0.2, expiresIn: 1 }),
]

const ids = (list: Ad[]) => list.map((item) => item.adId)

describe('useAdSorting', () => {
  it('sorts by success chance by default', () => {
    const { sortKey, sortedAds } = useAdSorting(ads)

    expect(sortKey.value).toBe('successRate')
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

  it.each(['reward', 'successRate', 'expiresIn'] as const)(
    'keeps the recommended ad first when sorting by %s',
    (key) => {
      const { sortKey, sortedAds } = useAdSorting([...ads, ad('r', { recommended: true })])

      sortKey.value = key

      expect(ids(sortedAds.value)[0]).toBe('r')
    },
  )

  it('breaks ties by sooner expiry', () => {
    const tied = [ad('late', { expiresIn: 6 }), ad('soon', { expiresIn: 2 })]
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
