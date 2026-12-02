<script setup lang="ts">
import { computed, type Component } from 'vue'
import type { ShopItem } from '../api/types'
import IconBook from './icons/IconBook.vue'
import IconClaw from './icons/IconClaw.vue'
import IconFlame from './icons/IconFlame.vue'
import IconItem from './icons/IconItem.vue'
import IconPlating from './icons/IconPlating.vue'
import IconPotion from './icons/IconPotion.vue'
import IconWings from './icons/IconWings.vue'
import BaseIconTile from './ui/BaseIconTile.vue'

const { item } = defineProps<{ item: ShopItem }>()

const icons: Record<string, Component> = {
  hpot: IconPotion,
  cs: IconClaw,
  ch: IconClaw,
  gas: IconFlame,
  rf: IconFlame,
  wax: IconPlating,
  iron: IconPlating,
  tricks: IconBook,
  mtrix: IconBook,
  wingpot: IconWings,
  wingpotmax: IconWings,
}

const icon = computed(() => icons[item.id] ?? IconItem)
</script>

<template>
  <BaseIconTile :tone="item.effect?.type === 'lives' ? 'success' : 'accent'">
    <component :is="icon" />
  </BaseIconTile>
</template>
