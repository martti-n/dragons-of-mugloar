<script setup lang="ts">
type Variant = 'primary' | 'secondary'

const {
  variant = 'primary',
  type = 'button',
  disabled = false,
  loading = false,
} = defineProps<{
  variant?: Variant
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  loading?: boolean
}>()

const variants = {
  primary: 'bg-primary text-primary-foreground',
  secondary: 'bg-secondary text-secondary-foreground',
} satisfies Record<Variant, string>
</script>

<template>
  <button
    :type
    :disabled="disabled || loading"
    :aria-busy="loading || undefined"
    class="inline-flex items-center justify-center rounded-control px-3 py-2 text-sm font-medium transition hover:enabled:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
    :class="variants[variant]"
  >
    <slot />
  </button>
</template>
