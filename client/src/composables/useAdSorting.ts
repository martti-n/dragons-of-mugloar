import { computed, ref, toValue, type MaybeRefOrGetter } from 'vue'
import type { Ad } from '../api/types'

export type SortKey = 'score' | 'reward' | 'successRate' | 'expiresIn'

// Both maps are keyed by SortKey, so a new key needs a label and a comparison to type-check.

export const sortLabels: Readonly<Record<SortKey, string>> = {
  score: 'Best expected value',
  reward: 'Reward',
  successRate: 'Success chance',
  expiresIn: 'Expiring soonest',
}

const compare: Record<SortKey, (a: Ad, b: Ad) => number> = {
  score: (a, b) => b.score - a.score,
  reward: (a, b) => b.reward - a.reward,
  successRate: (a, b) => b.successRate - a.successRate,
  expiresIn: (a, b) => a.expiresIn - b.expiresIn,
}

/**
 * Sorts ads by the chosen key; ties go to the ad that expires sooner.
 * Returns a new list, so the source list is not changed.
 */
export function useAdSorting(ads: MaybeRefOrGetter<Ad[]>) {
  const sortKey = ref<SortKey>('score')

  const sortedAds = computed(() =>
    toValue(ads).toSorted((a, b) => compare[sortKey.value](a, b) || a.expiresIn - b.expiresIn),
  )

  return { sortKey, sortedAds }
}
