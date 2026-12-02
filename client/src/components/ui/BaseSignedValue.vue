<script setup lang="ts">
import { computed } from 'vue'
import { formatSigned, signTone } from '../../lib/reputation'

const { value, label = '' } = defineProps<{ value: number; label?: string }>()

const tones = {
  up: 'text-success',
  down: 'text-danger',
  none: 'text-muted-foreground',
} as const

const text = computed(() => [label, formatSigned(value)].filter(Boolean).join(' '))
</script>

<template>
  <span class="tabular-nums" :class="tones[signTone(value)]">{{ text }}</span>
</template>
