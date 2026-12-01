<script setup lang="ts">
const { as = 'div' } = defineProps<{ as?: 'div' | 'section' | 'article' | 'aside' | 'li' }>()
</script>

<template>
  <component
    :is="as"
    class="rounded-card border-3 border-double border-border bg-surface p-4 text-surface-foreground shadow-card"
  >
    <slot />
  </component>
</template>
