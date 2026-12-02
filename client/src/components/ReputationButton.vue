<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { isNearTraps, REPUTATION_GROUPS } from '../lib/reputation'
import { useGameStore } from '../stores/game'
import IconScales from './icons/IconScales.vue'
import BaseButton from './ui/BaseButton.vue'
import BaseIconButton from './ui/BaseIconButton.vue'
import BasePopover from './ui/BasePopover.vue'
import BaseSignedValue from './ui/BaseSignedValue.vue'

const store = useGameStore()

const open = ref(false)
const panelId = useId()

const nearTraps = computed(() => isNearTraps(store.reputation))

const source = computed(() =>
  store.reputationCheckedTurn === null
    ? 'Estimated from your solves.'
    : `Checked on turn ${store.reputationCheckedTurn}, plus your solves since.`,
)
</script>

<template>
  <BasePopover :id="panelId" v-model:open="open" label="Reputation">
    <template #trigger="{ open: isOpen, toggle }">
      <BaseIconButton
        label="Reputation"
        :controls="panelId"
        :expanded="isOpen"
        :alert="nearTraps"
        @click="toggle"
      >
        <IconScales />
      </BaseIconButton>
    </template>

    <h2 class="text-sm font-semibold uppercase">Reputation</h2>

    <dl class="mt-2 flex flex-col gap-1 text-sm">
      <div v-for="group in REPUTATION_GROUPS" :key="group.key" class="flex justify-between">
        <dt>{{ group.label }}</dt>
        <dd class="font-semibold">
          <BaseSignedValue :value="store.reputation[group.key]" />
        </dd>
      </div>
    </dl>

    <p
      v-if="nearTraps"
      class="mt-3 rounded-control border border-danger bg-danger/10 px-2 py-1.5 text-xs text-danger"
    >
      At State −10 traps start to appear. Infiltrate and Investigate ads raise State.
    </p>

    <p class="mt-3 text-xs text-muted-foreground">{{ source }}</p>

    <BaseButton
      variant="outline"
      class="mt-3 w-full"
      :disabled="store.isBusy"
      :loading="store.isPending('reputation', 'reputation')"
      loading-label="Checking…"
      @click="store.checkReputation()"
    >
      Check now (costs 1 turn)
    </BaseButton>
  </BasePopover>
</template>
