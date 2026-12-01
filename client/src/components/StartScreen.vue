<script setup lang="ts">
import { GOAL_SCORE, useGameStore } from '../stores/game'
import BaseButton from './ui/BaseButton.vue'

const store = useGameStore()

const steps = [
  {
    title: 'Pick a mission',
    text: 'Each mission shows its risk and success chance. The best bet is marked Recommended.',
  },
  {
    title: 'Spend your gold',
    text: 'Healing potions restore a life. Items level up your dragon.',
  },
  {
    title: `Reach ${GOAL_SCORE} points`,
    text: 'A failed mission costs a life. Run out of lives and the game is over.',
  },
]
</script>

<template>
  <section class="mx-auto flex max-w-3xl flex-col items-center gap-8 py-10 text-center sm:py-16">
    <div class="flex flex-col gap-3">
      <h2 class="text-3xl font-bold tracking-tight sm:text-5xl">Ready for an adventure?</h2>
      <p class="text-lg text-balance text-muted-foreground">
        The people of Mugloar need a dragon for hire. Take on their missions, earn gold and keep
        your dragon alive.
      </p>
    </div>

    <ol class="grid w-full gap-4 text-left sm:grid-cols-3">
      <li v-for="(step, index) in steps" :key="step.title" class="flex gap-3">
        <span
          class="flex size-8 shrink-0 items-center justify-center rounded-pill bg-primary/10 text-sm font-semibold text-primary"
          aria-hidden="true"
        >
          {{ index + 1 }}
        </span>
        <div>
          <h3 class="font-semibold">{{ step.title }}</h3>
          <p class="text-sm text-muted-foreground">{{ step.text }}</p>
        </div>
      </li>
    </ol>

    <BaseButton size="lg" :loading="store.isBusy" loading-label="Starting…" @click="store.start">
      Start game
    </BaseButton>
  </section>
</template>
