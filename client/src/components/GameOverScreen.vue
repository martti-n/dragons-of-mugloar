<script setup lang="ts">
import { computed } from 'vue'
import { GOAL_SCORE, useGameStore } from '../stores/game'
import BaseButton from './ui/BaseButton.vue'
import BaseStat from './ui/BaseStat.vue'

const store = useGameStore()

const score = computed(() => store.game?.score ?? 0)
const reachedGoal = computed(() => score.value >= GOAL_SCORE)

const goalMessage = computed(() =>
  reachedGoal.value
    ? `Your dragon earned its keep: you passed the ${GOAL_SCORE}-point goal.`
    : `Short of the ${GOAL_SCORE}-point goal by ${GOAL_SCORE - score.value} this time.`,
)
</script>

<template>
  <section class="mx-auto flex max-w-xl flex-col items-center gap-8 py-10 text-center sm:py-16">
    <div class="flex flex-col gap-3">
      <h2 class="text-3xl font-bold tracking-tight sm:text-5xl">Game over</h2>
      <p class="text-lg text-balance text-muted-foreground">{{ goalMessage }}</p>
    </div>

    <div class="flex flex-col items-center gap-1">
      <p class="text-xs font-medium tracking-wide text-muted-foreground uppercase">Final score</p>
      <p
        class="text-6xl font-bold tabular-nums sm:text-7xl"
        :class="reachedGoal ? 'text-success' : 'text-foreground'"
      >
        {{ score }}
      </p>
    </div>

    <dl v-if="store.game" class="flex gap-10 text-center">
      <BaseStat label="Level" :value="store.game.level" />
      <BaseStat label="Turns" :value="store.game.turn" />
    </dl>

    <BaseButton size="lg" :loading="store.isBusy" loading-label="Starting…" @click="store.start">
      Play again
    </BaseButton>
  </section>
</template>
