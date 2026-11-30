<script setup lang="ts">
import { ref } from 'vue'
import { useGameStore } from '../stores/game'
import BaseButton from './ui/BaseButton.vue'
import BaseDialog from './ui/BaseDialog.vue'

const store = useGameStore()

const confirming = ref(false)

function restart() {
  if ((store.game?.turn ?? 0) > 0) {
    confirming.value = true
  } else {
    void store.start()
  }
}

function confirmRestart() {
  confirming.value = false
  void store.start()
}
</script>

<template>
  <BaseButton variant="secondary" :disabled="store.isBusy" @click="restart">Restart</BaseButton>

  <BaseDialog v-model:open="confirming" title="Restart the game?">
    Your current game and its score will be lost.
    <template #actions>
      <BaseButton variant="secondary" @click="confirming = false">Keep playing</BaseButton>
      <BaseButton @click="confirmRestart">Start new game</BaseButton>
    </template>
  </BaseDialog>
</template>
