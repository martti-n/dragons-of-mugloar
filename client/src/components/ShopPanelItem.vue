<script setup lang="ts">
import { computed } from 'vue'
import type { ShopItem } from '../api/types'
import { useGameStore } from '../stores/game'
import ShopItemIcon from './ShopItemIcon.vue'
import BaseButton from './ui/BaseButton.vue'

const { item, showCost = false } = defineProps<{ item: ShopItem; showCost?: boolean }>()

const store = useGameStore()

const affordable = computed(() => item.cost <= (store.activeGame?.gold ?? 0))
</script>

<template>
  <li class="flex items-center gap-3 py-2">
    <span class="flex min-w-0 flex-1 items-center gap-3" :class="{ 'opacity-50': !affordable }">
      <ShopItemIcon :item />
      <span class="text-sm">{{ item.name }}</span>
    </span>
    <span v-if="showCost" class="text-sm text-muted-foreground tabular-nums">
      {{ item.cost }} gold
    </span>
    <BaseButton
      variant="outline"
      :aria-label="`Buy ${item.name}`"
      :disabled="store.isBusy || !affordable"
      :loading="store.isPending('buy', item.id)"
      loading-label="Buying…"
      @click="store.buy(item.id)"
    >
      Buy
    </BaseButton>
  </li>
</template>
