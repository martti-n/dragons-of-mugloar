<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from '../stores/game'
import BaseButton from './ui/BaseButton.vue'
import BaseCard from './ui/BaseCard.vue'

const GOAL = 1000

const store = useGameStore()

const score = computed(() => store.game?.score ?? 0)

const goalMessage = computed(() =>
  score.value >= GOAL
    ? `You reached the ${GOAL}-point goal.`
    : `Short of the ${GOAL}-point goal this time.`,
)
</script>

<template>
  <BaseCard as="section" class="mx-auto flex max-w-md flex-col items-center gap-4 text-center">
    <h2 class="text-xl font-semibold">Game over</h2>
    <p>
      Final score <strong class="text-2xl tabular-nums">{{ score }}</strong>
    </p>
    <p class="text-sm text-muted-foreground">{{ goalMessage }}</p>
    <BaseButton :loading="store.isBusy" loading-label="Starting…" @click="store.start">
      Play again
    </BaseButton>
  </BaseCard>
</template>
