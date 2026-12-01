<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AdList from './components/AdList.vue'
import ErrorBanner from './components/ErrorBanner.vue'
import GameBar from './components/GameBar.vue'
import GameOverScreen from './components/GameOverScreen.vue'
import RestartButton from './components/RestartButton.vue'
import ResultToast from './components/ResultToast.vue'
import ShopPanel from './components/ShopPanel.vue'
import StartScreen from './components/StartScreen.vue'
import BaseDrawer from './components/ui/BaseDrawer.vue'
import { useGameStore } from './stores/game'

const store = useGameStore()

const shopOpen = ref(window.matchMedia('(min-width: 64rem)').matches)

onMounted(() => {
  void store.restore()
})
</script>

<template>
  <div
    class="transition-all duration-200 motion-reduce:transition-none"
    :class="{ 'lg:pr-80': store.activeGame && shopOpen }"
  >
    <div class="mx-auto flex max-w-6xl flex-col gap-4 p-4 pb-28 sm:p-6 sm:pb-28">
      <header class="flex items-center justify-between gap-4">
        <h1 class="text-lg font-semibold text-primary sm:text-2xl">Dragons of Mugloar</h1>
        <RestartButton v-if="store.activeGame" />
      </header>

      <main class="flex flex-col gap-4">
        <StartScreen v-if="store.status === 'idle'" />
        <GameOverScreen v-else-if="store.status === 'gameOver'" />
        <AdList v-else />
      </main>
    </div>
  </div>

  <div class="pointer-events-none fixed inset-x-4 top-4 z-toast flex flex-col items-center gap-2">
    <ErrorBanner class="pointer-events-auto w-full max-w-xl" />
    <ResultToast />
  </div>

  <GameBar v-model:shop-open="shopOpen" shop-id="shop-drawer" />

  <BaseDrawer v-if="store.activeGame" id="shop-drawer" v-model:open="shopOpen" label="Shop">
    <ShopPanel class="pb-28" />
  </BaseDrawer>
</template>
