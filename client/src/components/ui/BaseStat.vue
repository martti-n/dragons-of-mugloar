<script setup lang="ts">
// Renders a <dt>/<dd> pair, so it belongs inside a <dl>. The value inherits its text colour from the container.
defineProps<{ label: string; value: string | number }>()
</script>

<template>
  <div class="flex flex-col">
    <dt class="text-xs font-medium tracking-wide text-muted-foreground uppercase">{{ label }}</dt>
    <dd class="text-lg font-semibold tabular-nums">{{ value }}</dd>
  </div>
</template>
