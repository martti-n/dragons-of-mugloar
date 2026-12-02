<script setup lang="ts">
import { computed, type Component } from 'vue'
import { DRAGON_STATS, type StatKey } from '../lib/dragonStats'
import { useGameStore } from '../stores/game'
import IconBook from './icons/IconBook.vue'
import IconClaw from './icons/IconClaw.vue'
import IconFlame from './icons/IconFlame.vue'
import IconPlating from './icons/IconPlating.vue'
import IconWings from './icons/IconWings.vue'

const store = useGameStore()

const icons: Record<StatKey, Component> = {
  claws: IconClaw,
  fuel: IconFlame,
  plating: IconPlating,
  books: IconBook,
  wings: IconWings,
}

const stats = computed(() =>
  DRAGON_STATS.map(({ key, label }) => {
    const value = store.stats[key]

    return { key, value, icon: icons[key], description: `${label} ${value}` }
  }),
)
</script>

<template>
  <ul aria-label="Dragon stats" class="flex justify-around">
    <li
      v-for="stat in stats"
      :key="stat.key"
      :title="stat.description"
      class="flex items-center gap-1 font-semibold tabular-nums"
      :class="{ 'text-danger': stat.value === 0 }"
    >
      <component :is="stat.icon" :class="{ 'text-accent': stat.value > 0 }" />
      <span class="sr-only">{{ stat.description }}</span>
      <span aria-hidden="true" class="translate-y-px">{{ stat.value }}</span>
    </li>
  </ul>
</template>
