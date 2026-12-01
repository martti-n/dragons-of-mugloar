<script setup lang="ts">
import { computed, useId } from 'vue'
import { sortLabels, useAdSorting } from '../composables/useAdSorting'
import { useGameStore } from '../stores/game'
import AdCard from './AdCard.vue'

const store = useGameStore()

const headingId = useId()
const { sortKey, sortedAds } = useAdSorting(() => store.ads)

const emptyMessage = computed(() => (store.isBusy ? 'Loading missions…' : 'No missions right now.'))
</script>

<template>
  <section :aria-labelledby="headingId" class="flex flex-col gap-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 :id="headingId" class="text-lg font-semibold">Missions</h2>
      <label class="flex items-center gap-2 text-sm text-muted-foreground">
        Sort by
        <select
          v-model="sortKey"
          class="rounded-control border border-border bg-surface px-2 py-1 text-foreground"
        >
          <option v-for="(label, key) in sortLabels" :key :value="key">{{ label }}</option>
        </select>
      </label>
    </div>

    <p v-if="store.ads.length === 0" class="text-sm text-muted-foreground">
      {{ emptyMessage }}
    </p>

    <ul v-else class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <li v-for="ad in sortedAds" :key="ad.adId">
        <AdCard :ad />
      </li>
    </ul>
  </section>
</template>
