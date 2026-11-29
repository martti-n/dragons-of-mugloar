<script setup lang="ts">
import { computed } from 'vue'
import type { Ad } from '../api/types'
import { useGameStore } from '../stores/game'
import BaseButton from './ui/BaseButton.vue'
import BaseCard from './ui/BaseCard.vue'
import BasePill from './ui/BasePill.vue'

const { ad } = defineProps<{ ad: Ad }>()

const store = useGameStore()

const details = computed(() => [
  ad.probability,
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
        <BasePill v-if="ad.recommended" tone="accent">Recommended</BasePill>
        <h3 class="text-sm font-medium">{{ ad.message }}</h3>
      </div>
      <p class="shrink-0 text-lg font-semibold tabular-nums">{{ ad.reward }} gold</p>
    </div>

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
