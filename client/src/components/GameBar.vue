<script setup lang="ts">
import { formatCompact, formatNumber } from '../lib/format'
import { useGameStore } from '../stores/game'
import DragonStatsStrip from './DragonStatsStrip.vue'
import IconShop from './icons/IconShop.vue'
import ReputationButton from './ReputationButton.vue'
import BaseIconButton from './ui/BaseIconButton.vue'
import BaseStat from './ui/BaseStat.vue'

defineProps<{ shopId: string }>()

const shopOpen = defineModel<boolean>('shopOpen', { required: true })

const store = useGameStore()
</script>

<template>
  <section
    v-if="store.activeGame"
    aria-label="Game stats"
    class="fixed inset-x-4 bottom-4 z-bar mx-auto w-fit rounded-card border border-border bg-surface px-2 py-2 text-surface-foreground shadow-floating sm:px-6"
  >
    <div class="flex items-center gap-2 sm:gap-6">
      <dl class="grid flex-1 grid-cols-5 gap-x-2 text-center sm:gap-x-6">
        <BaseStat
          compact
          label="Score"
          :value="formatCompact(store.activeGame.score)"
          :full-value="formatNumber(store.activeGame.score)"
        />
        <BaseStat
          compact
          label="Gold"
          :value="formatCompact(store.activeGame.gold)"
          :full-value="formatNumber(store.activeGame.gold)"
        />
        <BaseStat
          compact
          label="Lives"
          :value="store.activeGame.lives"
          :danger="store.activeGame.lives === 1"
        />
        <BaseStat compact label="Level" :value="store.activeGame.level" />
        <BaseStat compact label="Turn" :value="store.activeGame.turn" />
      </dl>
      <ReputationButton />
    </div>
    <div class="mt-2 flex items-center gap-2 border-t border-dashed border-border pt-2 sm:gap-6">
      <DragonStatsStrip class="flex-1" />
      <BaseIconButton
        label="Shop"
        :controls="shopId"
        :expanded="shopOpen"
        @click="shopOpen = !shopOpen"
      >
        <IconShop />
      </BaseIconButton>
    </div>
  </section>
</template>
