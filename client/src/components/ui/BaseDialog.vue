<script setup lang="ts">
import { useId, useTemplateRef, watch } from 'vue'

defineProps<{ title: string }>()

const open = defineModel<boolean>('open', { required: true })

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const titleId = useId()

watch(open, (isOpen) => {
  if (isOpen) {
    dialog.value?.showModal()
  } else {
    dialog.value?.close()
  }
})
</script>

<template>
  <dialog
    ref="dialog"
    :aria-labelledby="titleId"
    class="m-auto w-full max-w-sm rounded-card border border-border bg-surface p-6 text-surface-foreground shadow-floating backdrop:bg-foreground/40"
    @close="open = false"
  >
    <h2 :id="titleId" class="text-lg font-semibold">{{ title }}</h2>
    <div class="mt-2 text-sm text-muted-foreground">
      <slot />
    </div>
    <div class="mt-6 flex justify-end gap-2">
      <slot name="actions" />
    </div>
  </dialog>
</template>
