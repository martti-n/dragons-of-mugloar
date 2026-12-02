<script setup lang="ts">
type Tone = 'success' | 'accent'

const { tone } = defineProps<{ tone: Tone }>()

const tones = {
  success: 'bg-success/10 text-success',
  accent: 'bg-accent/10 text-accent',
} satisfies Record<Tone, string>
</script>

<template>
  <span class="inline-grid size-8 shrink-0 place-items-center rounded-control" :class="tones[tone]">
    <slot />
  </span>
</template>
