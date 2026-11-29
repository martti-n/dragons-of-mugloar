<script setup lang="ts">
defineProps<{ label: string; value: string | number }>()
</script>

<template>
  <div class="flex flex-col">
    <dt class="text-xs font-medium tracking-wide text-muted-foreground uppercase">{{ label }}</dt>
    <dd class="text-lg font-semibold tabular-nums">{{ value }}</dd>
  </div>
</template>
