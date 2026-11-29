<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AdList from './components/AdList.vue'
import ErrorBanner from './components/ErrorBanner.vue'
import GameOverScreen from './components/GameOverScreen.vue'
import IconShop from './components/icons/IconShop.vue'
import ResultToast from './components/ResultToast.vue'
import ShopPanel from './components/ShopPanel.vue'
import StartScreen from './components/StartScreen.vue'
import StatsBar from './components/StatsBar.vue'
import BaseButton from './components/ui/BaseButton.vue'
import BaseDialog from './components/ui/BaseDialog.vue'
import BaseDrawer from './components/ui/BaseDrawer.vue'
import { useGameStore } from './stores/game'

const store = useGameStore()

// Open beside the ads where there is room (Tailwind's lg breakpoint), closed on smaller screens.
const shopOpen = ref(window.matchMedia('(min-width: 64rem)').matches)

const confirmingRestart = ref(false)

// Once a turn has been played there is progress to lose, so ask first.
function restart() {
  if ((store.game?.turn ?? 0) > 0) {
    confirmingRestart.value = true
  } else {
    void store.start()
  }
}

function confirmRestart() {
  confirmingRestart.value = false
  void store.start()
}

onMounted(() => {
  void store.restore()
})
</script>

<template>
  <!--
    The right padding makes room for the open shop drawer on large screens. Padding is the only
    property that changes here, and it animates with the drawer's duration, so both move together.
  -->
  <div
    class="transition-all duration-200 motion-reduce:transition-none"
    :class="{ 'lg:pr-80': store.activeGame && shopOpen }"
  >
    <!-- Bottom padding keeps the last content clear of the floating stats bar. -->
    <div class="mx-auto flex max-w-6xl flex-col gap-4 p-4 pb-28 sm:p-6 sm:pb-28">
      <header class="flex items-center justify-between gap-4">
        <h1 class="text-2xl font-semibold">Dragons of Mugloar</h1>
        <BaseButton
          v-if="store.activeGame"
          variant="secondary"
          :disabled="store.isBusy"
          @click="restart"
        >
          Restart
        </BaseButton>
      </header>

      <main class="flex flex-col gap-4">
        <ErrorBanner />
        <StartScreen v-if="store.status === 'idle'" />
        <GameOverScreen v-else-if="store.status === 'gameOver'" />
        <AdList v-else />
      </main>
    </div>
  </div>

  <ResultToast />

  <StatsBar>
    <BaseButton
      variant="secondary"
      class="aria-expanded:bg-primary/10 aria-expanded:text-primary aria-expanded:ring-1 aria-expanded:ring-primary/40 aria-expanded:ring-inset"
      aria-label="Shop"
      aria-controls="shop-drawer"
      :aria-expanded="shopOpen"
      @click="shopOpen = !shopOpen"
    >
      <IconShop />
    </BaseButton>
  </StatsBar>

  <BaseDrawer v-if="store.activeGame" id="shop-drawer" v-model:open="shopOpen" label="Shop">
    <ShopPanel class="pb-28" />
  </BaseDrawer>

  <BaseDialog v-model:open="confirmingRestart" title="Restart the game?">
    Your current game and its score will be lost.
    <template #actions>
      <BaseButton variant="secondary" @click="confirmingRestart = false">Keep playing</BaseButton>
      <BaseButton @click="confirmRestart">Start new game</BaseButton>
    </template>
  </BaseDialog>
</template>
