<script setup lang="ts">
import { computed, useId } from 'vue'
import { useGameStore } from '../stores/game'
import BaseButton from './ui/BaseButton.vue'

const store = useGameStore()

const gold = computed(() => store.activeGame?.gold ?? 0)

const headingId = useId()
</script>

<template>
  <section :aria-labelledby="headingId" class="flex flex-col gap-3 p-4">
    <h2 :id="headingId" class="text-lg font-semibold">Shop</h2>
    <p class="text-sm text-muted-foreground">
      Items raise your dragon's level, which helps with harder missions. A healing potion restores a
      life.
    </p>

    <ul class="divide-y divide-border">
      <li
        v-for="item in store.shop"
        :key="item.id"
        class="flex items-center justify-between gap-3 py-2"
      >
        <span class="text-sm">{{ item.name }}</span>
        <span class="flex shrink-0 items-center gap-3">
          <span class="text-sm text-muted-foreground tabular-nums">{{ item.cost }} gold</span>
          <BaseButton
            variant="outline"
            :aria-label="`Buy ${item.name}`"
            :disabled="store.isBusy || item.cost > gold"
            :loading="store.isPending('buy', item.id)"
            loading-label="Buying…"
            @click="store.buy(item.id)"
          >
            Buy
          </BaseButton>
        </span>
      </li>
    </ul>
  </section>
</template>
