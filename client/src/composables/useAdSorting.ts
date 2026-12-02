import { computed, ref, toValue, type MaybeRefOrGetter } from 'vue'
import type { Ad } from '../api/types'

type SortKey = 'expectedReward' | 'reward' | 'successRate' | 'expiresIn'

export const sortLabels: Readonly<Record<SortKey, string>> = {
  expectedReward: 'Expected reward',
  reward: 'Reward',
  successRate: 'Success chance',
  expiresIn: 'Expiring soonest',
}

const compare: Record<SortKey, (a: Ad, b: Ad) => number> = {
  expectedReward: (a, b) => b.expectedReward - a.expectedReward,
  reward: (a, b) => b.reward - a.reward,
  successRate: (a, b) => b.successRate - a.successRate,
  expiresIn: (a, b) => a.expiresIn - b.expiresIn,
}

const recommendedFirst = (a: Ad, b: Ad) => Number(b.recommended) - Number(a.recommended)

export function useAdSorting(ads: MaybeRefOrGetter<Ad[]>) {
  const sortKey = ref<SortKey>('expectedReward')

  const sortedAds = computed(() =>
    toValue(ads).toSorted(
      (a, b) => recommendedFirst(a, b) || compare[sortKey.value](a, b) || compare.expiresIn(a, b),
    ),
  )

  return { sortKey, sortedAds }
}
