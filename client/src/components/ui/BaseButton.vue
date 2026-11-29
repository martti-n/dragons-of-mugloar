<script setup lang="ts">
type Variant = 'primary' | 'secondary' | 'outline'

const { variant = 'primary', loadingLabel = '' } = defineProps<{
  variant?: Variant
  disabled?: boolean
  loading?: boolean
  loadingLabel?: string
}>()

const variants = {
  primary: 'bg-primary text-primary-foreground hover:enabled:brightness-95',
  secondary: 'bg-secondary text-secondary-foreground hover:enabled:brightness-95',
  outline: 'bg-surface text-primary ring-1 ring-primary ring-inset hover:enabled:bg-primary/10',
} satisfies Record<Variant, string>
</script>

<template>
  <button
    type="button"
    :disabled="disabled || loading"
    :aria-busy="loading || undefined"
    class="inline-flex cursor-pointer items-center justify-center rounded-control px-3 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50"
    :class="variants[variant]"
  >
    <template v-if="loading && loadingLabel">{{ loadingLabel }}</template>
    <slot v-else />
  </button>
</template>
