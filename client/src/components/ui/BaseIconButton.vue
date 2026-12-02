<script setup lang="ts">
import { computed } from 'vue'
import BaseButton from './BaseButton.vue'

const { label, alert = false } = defineProps<{
  label: string
  expanded?: boolean
  controls: string
  alert?: boolean
}>()

defineEmits<{ click: [] }>()

const accessibleName = computed(() => (alert ? `${label}, needs attention` : label))
</script>

<template>
  <BaseButton
    variant="secondary"
    class="relative aria-expanded:bg-primary/10 aria-expanded:text-primary aria-expanded:ring-1 aria-expanded:ring-primary/40 aria-expanded:ring-inset"
    :aria-label="accessibleName"
    :title="label"
    :aria-expanded="expanded"
    :aria-controls="controls"
    @click="$emit('click')"
  >
    <slot />
    <span
      v-if="alert"
      aria-hidden="true"
      class="absolute -top-1.5 -right-1.5 rounded-pill bg-danger px-1.5 text-xs leading-4 font-bold text-primary-foreground"
    >
      !
    </span>
  </BaseButton>
</template>
