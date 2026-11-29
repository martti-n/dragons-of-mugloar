<script setup lang="ts">
import { useGameStore } from '../stores/game'
import BaseStat from './ui/BaseStat.vue'

const store = useGameStore()
</script>

<template>
  <!--
    Floats at the bottom centre, so the stats stay in view while the player scrolls the ads.
    z-20 keeps it above the shop drawer (z-10), so the shop toggle is always reachable.
  -->
  <section
    v-if="store.activeGame"
    aria-label="Game stats"
    class="fixed inset-x-4 bottom-4 z-20 mx-auto w-fit rounded-card border border-border bg-surface px-3 py-2 text-surface-foreground shadow-floating sm:px-6"
  >
    <div class="flex items-center gap-3 sm:gap-6">
      <dl class="grid grid-cols-5 gap-x-3 text-center sm:gap-x-6">
        <BaseStat label="Score" :value="store.activeGame.score" />
        <BaseStat label="Gold" :value="store.activeGame.gold" />
        <BaseStat label="Lives" :value="store.activeGame.lives" />
        <BaseStat label="Level" :value="store.activeGame.level" />
        <BaseStat label="Turn" :value="store.activeGame.turn" />
      </dl>
      <slot />
    </div>
  </section>
</template>
