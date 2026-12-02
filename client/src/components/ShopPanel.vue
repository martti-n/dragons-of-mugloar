<script setup lang="ts">
import { computed, useId } from 'vue'
import type { ShopItem } from '../api/types'
import { useGameStore } from '../stores/game'
import ShopPanelItem from './ShopPanelItem.vue'

const store = useGameStore()

const gold = computed(() => store.activeGame?.gold ?? 0)

const headingId = useId()

const GROUPS = [
  { key: 'lives-1', label: 'Heal · +1 life' },
  { key: 'levels-1', label: '+1 level' },
  { key: 'levels-2', label: '+2 levels' },
  { key: 'other', label: 'Other' },
]

const groupKey = ({ effect }: ShopItem) => {
  const key = effect ? `${effect.type}-${effect.amount}` : 'other'

  return GROUPS.some((group) => group.key === key) ? key : 'other'
}

const groups = computed(() =>
  GROUPS.map((group) => {
    const items = store.shop.filter((item) => groupKey(item) === group.key)
    const cost = items[0]?.cost ?? 0

    return { ...group, items, cost, affordable: items.some((item) => item.cost <= gold.value) }
  }).filter((group) => group.items.length > 0),
)
</script>

<template>
  <section :aria-labelledby="headingId" class="flex flex-col gap-4 p-4">
    <h2 :id="headingId" class="text-lg font-semibold">Shop</h2>

    <section v-for="group in groups" :key="group.key" class="flex flex-col">
      <div
        class="flex items-baseline justify-between gap-3 text-xs font-medium tracking-wide text-muted-foreground uppercase"
      >
        <h3>{{ group.label }}</h3>
        <span
          v-if="group.key !== 'other'"
          class="tabular-nums"
          :class="{ 'text-danger': !group.affordable }"
        >
          {{ group.cost }} gold
        </span>
      </div>

      <ul class="divide-y divide-border">
        <ShopPanelItem
          v-for="item in group.items"
          :key="item.id"
          :item
          :show-cost="group.key === 'other'"
        />
      </ul>
    </section>
  </section>
</template>
