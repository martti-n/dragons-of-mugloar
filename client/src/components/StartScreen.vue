<script setup lang="ts">
import { useGameStore } from '../stores/game'
import BaseButton from './ui/BaseButton.vue'
import BaseCard from './ui/BaseCard.vue'

const store = useGameStore()
</script>

<template>
  <BaseCard as="section" class="mx-auto flex max-w-md flex-col items-center gap-4 text-center">
    <h2 class="text-xl font-semibold">Ready for an adventure?</h2>
    <p class="text-sm text-muted-foreground">
      Solve ads to earn gold and score, and buy items to level up your dragon. Reach 1000 points
      before you run out of lives.
    </p>
    <BaseButton :loading="store.isBusy" loading-label="Starting…" @click="store.start">
      Start game
    </BaseButton>
  </BaseCard>
</template>
