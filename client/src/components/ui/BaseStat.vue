<script setup lang="ts">
import { computed } from 'vue'

const { value, fullValue = '' } = defineProps<{
  label: string
  value: string | number
  fullValue?: string
  danger?: boolean
  compact?: boolean
}>()

const shortened = computed(() => fullValue !== '' && fullValue !== String(value))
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
      :title="shortened ? fullValue : undefined"
      class="font-semibold tabular-nums"
      :class="[compact ? 'text-base sm:text-lg' : 'text-lg', { 'text-danger': danger }]"
    >
      <template v-if="shortened">
        <span aria-hidden="true">{{ value }}</span>
        <span class="sr-only">{{ fullValue }}</span>
      </template>
      <template v-else>{{ value }}</template>
    </dd>
  </div>
</template>
