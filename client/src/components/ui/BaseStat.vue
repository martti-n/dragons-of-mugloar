<script setup lang="ts">
defineProps<{ label: string; value: string | number; danger?: boolean; compact?: boolean }>()
</script>

<template>
  <div class="flex flex-col">
    <dt
      class="text-xs font-medium uppercase"
      :class="[
        compact ? 'sm:tracking-wide' : 'tracking-wide',
        danger ? 'text-danger' : 'text-muted-foreground',
      ]"
    >
      {{ label }}
    </dt>
    <dd
      class="font-semibold tabular-nums"
      :class="[compact ? 'text-base sm:text-lg' : 'text-lg', { 'text-danger': danger }]"
    >
      {{ value }}
    </dd>
  </div>
</template>
