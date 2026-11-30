<script setup lang="ts">
import { computed } from 'vue'
import type { Ad } from '../api/types'
import { useGameStore } from '../stores/game'
import BaseButton from './ui/BaseButton.vue'
import BaseCard from './ui/BaseCard.vue'
import BasePill from './ui/BasePill.vue'

const { ad } = defineProps<{ ad: Ad }>()

const store = useGameStore()

const trapWarnings = [
  'Sounds too good to be true? It probably is.',
  'Easy job, huge reward. Your dragon smells a trap.',
  'Nobody pays this much for an easy job.',
  "Big gold, no risk? Even your dragon isn't buying it.",
  'That much gold for a stroll? Someone wants your dragon gone.',
  'The easy ones with big rewards never come back.',
  'If it were that easy, someone else would have taken it.',
]

const trapWarning = computed(() => {
  // Picked from the adId, so an ad keeps its line across refetches and reloads.
  const hash = [...ad.adId].reduce((sum, char) => sum + char.charCodeAt(0), 0)

  return trapWarnings[hash % trapWarnings.length]
})

const riskTone = computed(() => {
  if (ad.successRate >= 0.85) return 'success'
  if (ad.successRate >= 0.5) return 'warning'

  return 'danger'
})

const details = computed(() => [
  `${Math.round(ad.successRate * 100)}% success`,
  `${ad.expiresIn} ${ad.expiresIn === 1 ? 'turn' : 'turns'} left`,
])
</script>

<template>
  <BaseCard
    as="article"
    class="flex h-full flex-col gap-3"
    :class="{ 'ring-2 ring-accent': ad.recommended }"
  >
    <div class="flex items-start justify-between gap-4">
      <div class="flex flex-col items-start gap-2">
        <div class="flex flex-wrap gap-1.5">
          <BasePill v-if="ad.recommended" tone="accent">Recommended</BasePill>
          <BasePill :tone="riskTone">{{ ad.probability }}</BasePill>
        </div>
        <h3 class="text-sm font-medium">{{ ad.message }}</h3>
      </div>
      <p class="shrink-0 text-lg font-semibold tabular-nums">{{ ad.reward }} gold</p>
    </div>

    <p v-if="ad.trap" class="text-sm text-danger">
      {{ trapWarning }}
    </p>

    <p class="mt-auto flex flex-wrap gap-x-2 text-sm text-muted-foreground tabular-nums">
      <template v-for="(detail, index) in details" :key="detail">
        <span v-if="index > 0" aria-hidden="true">·</span>
        <span>{{ detail }}</span>
      </template>
    </p>

    <BaseButton
      :variant="ad.recommended ? 'primary' : 'outline'"
      :disabled="store.isBusy"
      :loading="store.isPending('solve', ad.adId)"
      loading-label="Solving…"
      @click="store.solve(ad.adId)"
    >
      Solve
    </BaseButton>
  </BaseCard>
</template>
