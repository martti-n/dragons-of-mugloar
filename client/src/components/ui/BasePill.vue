<script setup lang="ts">
export type PillTone = 'neutral' | 'success' | 'warning' | 'danger' | 'accent'

const { tone = 'neutral' } = defineProps<{ tone?: PillTone }>()

const tones = {
  neutral: 'bg-muted text-muted-foreground ring-border',
  success: 'bg-success/10 text-success ring-success/25',
  warning: 'bg-warning/10 text-warning ring-warning/25',
  danger: 'bg-danger/10 text-danger ring-danger/25',
  accent: 'bg-accent/10 text-accent ring-accent/25',
} satisfies Record<PillTone, string>
</script>

<template>
  <span
    class="inline-flex items-center rounded-pill px-2 py-0.5 text-xs font-medium ring-1 ring-inset"
    :class="tones[tone]"
  >
    <slot />
  </span>
</template>
