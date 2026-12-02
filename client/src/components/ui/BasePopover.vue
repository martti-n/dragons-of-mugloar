<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'

defineProps<{ id: string; label: string }>()

const open = defineModel<boolean>('open', { required: true })

const root = useTemplateRef<HTMLElement>('root')

function toggle() {
  open.value = !open.value
}

/** On the document, not the panel: pressing a button that then disables itself drops focus to the page. */
function closeOnEscape(event: KeyboardEvent) {
  if (!open.value || event.key !== 'Escape') {
    return
  }

  open.value = false
  root.value?.querySelector('button')?.focus()
}

function closeOnPressOutside(event: Event) {
  if (open.value && !root.value?.contains(event.target as Node)) {
    open.value = false
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', closeOnPressOutside)
  document.addEventListener('keydown', closeOnEscape)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', closeOnPressOutside)
  document.removeEventListener('keydown', closeOnEscape)
})
</script>

<template>
  <div ref="root" class="relative">
    <slot name="trigger" :open :toggle />
    <div
      v-show="open"
      :id
      role="dialog"
      :aria-label="label"
      class="absolute right-0 bottom-full mb-3 w-72 rounded-card border border-border bg-surface p-4 text-surface-foreground shadow-floating"
    >
      <slot />
    </div>
  </div>
</template>
