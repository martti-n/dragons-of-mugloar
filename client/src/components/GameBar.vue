<script setup lang="ts">
import { useGameStore } from '../stores/game'
import IconShop from './icons/IconShop.vue'
import BaseIconButton from './ui/BaseIconButton.vue'
import BaseStat from './ui/BaseStat.vue'

defineProps<{ shopId: string }>()

const shopOpen = defineModel<boolean>('shopOpen', { required: true })

const store = useGameStore()
</script>

<template>
  <section
    v-if="store.activeGame"
    aria-label="Game stats"
    class="fixed inset-x-4 bottom-4 z-bar mx-auto w-fit rounded-card border border-border bg-surface px-3 py-2 text-surface-foreground shadow-floating sm:px-6"
  >
    <div class="flex items-center gap-3 sm:gap-6">
      <dl class="grid grid-cols-5 gap-x-3 text-center sm:gap-x-6">
        <BaseStat label="Score" :value="store.activeGame.score" />
        <BaseStat label="Gold" :value="store.activeGame.gold" />
        <BaseStat
          label="Lives"
          :value="store.activeGame.lives"
          :danger="store.activeGame.lives === 1"
        />
        <BaseStat label="Level" :value="store.activeGame.level" />
        <BaseStat label="Turn" :value="store.activeGame.turn" />
      </dl>
      <BaseIconButton
        label="Shop"
        :controls="shopId"
        :expanded="shopOpen"
        @click="shopOpen = !shopOpen"
      >
        <IconShop />
      </BaseIconButton>
    </div>
  </section>
</template>
