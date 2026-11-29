import { computed, ref, toValue, type MaybeRefOrGetter } from 'vue'
import type { Ad } from '../api/types'

type SortKey = 'reward' | 'successRate' | 'expiresIn'

// Both maps are keyed by SortKey, so a new key needs a label and a comparison to type-check.

export const sortLabels: Readonly<Record<SortKey, string>> = {
  reward: 'Reward',
  successRate: 'Success chance',
  expiresIn: 'Expiring soonest',
}

const compare: Record<SortKey, (a: Ad, b: Ad) => number> = {
  reward: (a, b) => b.reward - a.reward,
  successRate: (a, b) => b.successRate - a.successRate,
  expiresIn: (a, b) => a.expiresIn - b.expiresIn,
}

const recommendedFirst = (a: Ad, b: Ad) => Number(b.recommended) - Number(a.recommended)

/**
 * Keeps the recommended ad first, then sorts by the chosen key; ties go to the ad that expires
 * sooner. Returns a new list, so the source list is not changed.
 */
export function useAdSorting(ads: MaybeRefOrGetter<Ad[]>) {
  const sortKey = ref<SortKey>('successRate')

  const sortedAds = computed(() =>
    toValue(ads).toSorted(
      (a, b) => recommendedFirst(a, b) || compare[sortKey.value](a, b) || compare.expiresIn(a, b),
    ),
  )

  return { sortKey, sortedAds }
}
