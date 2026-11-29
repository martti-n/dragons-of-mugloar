<script setup lang="ts">
import { onWatcherCleanup, ref, watch } from 'vue'
import { useGameStore } from '../stores/game'

const TOAST_VISIBLE_MS = 5000

const store = useGameStore()

const visible = ref(false)

// Each new result shows the toast and starts its own timer; the cleanup cancels the previous one.
watch(
  () => store.lastResult,
  (next) => {
    visible.value = next !== null

    if (!next) return

    const timer = setTimeout(() => (visible.value = false), TOAST_VISIBLE_MS)

    onWatcherCleanup(() => clearTimeout(timer))
  },
)
</script>

<template>
  <div
    v-if="store.activeGame"
    role="status"
    class="pointer-events-none fixed inset-x-4 top-4 z-30 flex justify-center"
  >
    <Transition
      enter-active-class="transition duration-200 motion-reduce:transition-none"
      leave-active-class="transition duration-200 motion-reduce:transition-none"
      enter-from-class="-translate-y-2 opacity-0"
      leave-to-class="-translate-y-2 opacity-0"
    >
      <p
        v-if="visible && store.lastResult"
        class="max-w-md rounded-card border border-border bg-surface px-4 py-2 text-sm font-medium shadow-floating"
        :class="store.lastResult.success ? 'text-success' : 'text-danger'"
      >
        {{ store.lastResult.message }}
      </p>
    </Transition>
  </div>
</template>
