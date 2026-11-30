<script setup lang="ts">
defineProps<{ label: string; value: string | number; danger?: boolean }>()
</script>

<template>
  <div class="flex flex-col">
    <dt
      class="text-xs font-medium tracking-wide uppercase"
      :class="danger ? 'text-danger' : 'text-muted-foreground'"
    >
      {{ label }}
    </dt>
    <dd class="text-lg font-semibold tabular-nums" :class="{ 'text-danger': danger }">
      {{ value }}
    </dd>
  </div>
</template>
