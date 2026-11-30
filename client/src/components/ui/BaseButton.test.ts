import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import BaseButton from './BaseButton.vue'

describe('BaseButton', () => {
  it('renders its slot as a plain button by default', () => {
    const wrapper = mount(BaseButton, { slots: { default: 'Start' } })

    expect(wrapper.text()).toBe('Start')
    expect(wrapper.attributes('type')).toBe('button')
  })

  it('accepts another button type', () => {
    const wrapper = mount(BaseButton, { props: { type: 'submit' } })

    expect(wrapper.attributes('type')).toBe('submit')
  })

  it('is disabled and marked busy while loading', () => {
    const wrapper = mount(BaseButton, { props: { loading: true } })

    expect(wrapper.attributes('disabled')).toBeDefined()
    expect(wrapper.attributes('aria-busy')).toBe('true')
  })

  it('calls the click handler only when enabled', async () => {
    const onClick = vi.fn()
    const enabled = mount(BaseButton, { attrs: { onClick } })
    const disabled = mount(BaseButton, { props: { disabled: true }, attrs: { onClick } })

    await enabled.trigger('click')
    await disabled.trigger('click')

    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
