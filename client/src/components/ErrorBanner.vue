<script setup lang="ts">
import { useGameStore } from '../stores/game'
import BaseButton from './ui/BaseButton.vue'

const store = useGameStore()
</script>

<template>
  <div
    v-if="store.error"
    role="alert"
    class="flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger/25 bg-surface p-3 text-sm text-danger shadow-floating"
  >
    <p>{{ store.error }}</p>
    <div class="flex gap-2">
      <BaseButton v-if="store.activeGame" variant="secondary" @click="store.reload">
        Reload
      </BaseButton>
      <BaseButton variant="secondary" @click="store.dismissError">Dismiss</BaseButton>
    </div>
  </div>
</template>
