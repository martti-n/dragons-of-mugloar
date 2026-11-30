<script setup lang="ts">
defineProps<{ id: string; label: string }>()

const open = defineModel<boolean>('open', { required: true })
</script>

<template>
  <Transition
    enter-active-class="transition-transform duration-200 motion-reduce:transition-none"
    leave-active-class="transition-transform duration-200 motion-reduce:transition-none"
    enter-from-class="translate-x-full"
    leave-to-class="translate-x-full"
  >
    <aside
      v-show="open"
      :id
      :aria-label="label"
      class="fixed inset-y-0 right-0 z-drawer w-80 max-w-full overflow-y-auto border-l border-border bg-surface text-surface-foreground shadow-floating"
    >
      <slot />
    </aside>
  </Transition>
</template>
