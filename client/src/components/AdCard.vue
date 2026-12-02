<script setup lang="ts">
import { computed } from 'vue'
import type { Ad } from '../api/types'
import { changedGroups } from '../lib/reputation'
import { useGameStore } from '../stores/game'
import BaseButton from './ui/BaseButton.vue'
import BaseCard from './ui/BaseCard.vue'
import BasePill from './ui/BasePill.vue'
import BaseSignedValue from './ui/BaseSignedValue.vue'

const { ad } = defineProps<{ ad: Ad }>()

const store = useGameStore()

const trapWarnings = [
  '"Super awesome"? Your dragon has heard that one before.',
  'Nobody honest calls it "super awesome".',
  'Your dragon has learned to fear the words "super awesome".',
  'Awesome, maybe. Super awesome? Smells like a trap.',
  'Your dragon read this twice and growled both times.',
  'Sounds too good to be true? It probably is.',
]

const trapWarning = computed(() => {
  // Picked from the adId, so an ad keeps its line across refetches and reloads.
  const hash = [...ad.adId].reduce((sum, char) => sum + char.charCodeAt(0), 0)

  return trapWarnings[hash % trapWarnings.length]
})

const riskTone = computed(() => {
  if (ad.successRate >= 0.85) {
    return 'success'
  }

  if (ad.successRate >= 0.5) {
    return 'warning'
  }

  return 'danger'
})

const successLabel = computed(() => `${Math.round(ad.successRate * 100)}% success`)

const reputationChanges = computed(() => (ad.reputation ? changedGroups(ad.reputation) : []))

const turnsLeft = computed(() => `${ad.expiresIn} ${ad.expiresIn === 1 ? 'turn' : 'turns'} left`)
</script>

<template>
  <BaseCard
    as="article"
    class="relative flex h-full flex-col gap-3"
    :class="{ 'ring-2 ring-accent': ad.recommended }"
  >
    <span
      v-if="ad.recommended"
      class="absolute -top-3 left-3 rounded-control bg-surface px-2 pt-0.75 pb-px text-xs font-semibold tracking-wide text-accent uppercase ring-2 ring-accent"
    >
      Recommended
    </span>
    <div class="flex items-start justify-between gap-4">
      <div class="flex flex-col items-start gap-2">
        <div class="flex flex-wrap gap-1.5">
          <BasePill :tone="riskTone">{{ ad.probability }}</BasePill>
        </div>
        <h3 class="text-sm font-medium">{{ ad.message }}</h3>
      </div>
      <div class="shrink-0 text-right">
        <p class="text-lg font-semibold tabular-nums">{{ ad.reward }} gold</p>
        <p class="text-xs text-muted-foreground">
          expected <BaseSignedValue :value="Math.round(ad.expectedValue)" />
        </p>
      </div>
    </div>

    <p v-if="ad.trap" class="text-sm text-danger">
      {{ trapWarning }}
    </p>

    <p class="mt-auto flex flex-wrap gap-x-2 text-sm text-muted-foreground tabular-nums">
      <span>{{ successLabel }}</span>
      <span aria-hidden="true">·</span>
      <span>{{ turnsLeft }}</span>
    </p>

    <p
      v-if="reputationChanges.length > 0"
      class="flex flex-wrap items-baseline gap-x-2 border-t border-dashed border-border pt-2 text-sm"
    >
      <span class="text-xs tracking-wide text-muted-foreground uppercase">Reputation</span>
      <BaseSignedValue
        v-for="change in reputationChanges"
        :key="change.label"
        :label="change.label"
        :value="change.value"
      />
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
