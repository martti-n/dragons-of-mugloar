import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import BasePopover from '../../../src/components/ui/BasePopover.vue'

function mountPopover(open: boolean) {
  const wrapper = mount(BasePopover, {
    attachTo: document.body,
    props: {
      id: 'panel',
      label: 'Reputation',
      open,
      'onUpdate:open': (value: boolean) => wrapper.setProps({ open: value }),
    },
    slots: {
      trigger: `<template #trigger="{ toggle }"><button id="trigger" @click="toggle">Open</button></template>`,
      default: '<p id="inside">Panel</p>',
    },
  })

  return wrapper
}

describe('BasePopover', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('hides the panel while closed', () => {
    expect(mountPopover(false).get('[role="dialog"]').isVisible()).toBe(false)
  })

  it('opens from the trigger', async () => {
    const wrapper = mountPopover(false)

    await wrapper.get('#trigger').trigger('click')

    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([true])
    expect(wrapper.get('[role="dialog"]').attributes('aria-label')).toBe('Reputation')
  })

  it('closes on Escape and gives focus back to the trigger', async () => {
    const wrapper = mountPopover(true)

    await wrapper.get('#inside').trigger('keydown', { key: 'Escape' })

    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false])
    expect(document.activeElement?.id).toBe('trigger')
  })

  it('closes on Escape after focus has left it', () => {
    const wrapper = mountPopover(true)

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))

    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false])
    expect(document.activeElement?.id).toBe('trigger')
  })

  it('closes on a press outside', () => {
    const wrapper = mountPopover(true)

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))

    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false])
  })

  it('stays open on a press inside', async () => {
    const wrapper = mountPopover(true)

    await wrapper.get('#inside').trigger('pointerdown')

    expect(wrapper.emitted('update:open')).toBeUndefined()
  })
})
