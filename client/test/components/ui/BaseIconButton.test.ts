import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import BaseIconButton from '../../../src/components/ui/BaseIconButton.vue'

const mountButton = (props: { expanded?: boolean; alert?: boolean } = {}) =>
  mount(BaseIconButton, {
    props: { label: 'Reputation', controls: 'panel', ...props },
    slots: { default: '<svg />' },
  })

describe('BaseIconButton', () => {
  it('names itself with its label and emits clicks', async () => {
    const wrapper = mountButton()
    const button = wrapper.get('button')

    expect(button.attributes('aria-label')).toBe('Reputation')
    expect(button.attributes('title')).toBe('Reputation')

    await button.trigger('click')

    expect(wrapper.emitted('click')).toHaveLength(1)
  })

  it('shows a badge and says so when it needs attention', () => {
    const wrapper = mountButton({ alert: true })

    expect(wrapper.get('button').attributes('aria-label')).toBe('Reputation, needs attention')
    expect(wrapper.text()).toContain('!')
  })

  it('shows no badge by default', () => {
    expect(mountButton().text()).not.toContain('!')
  })

  it('reports whether what it controls is open', () => {
    expect(mountButton({ expanded: true }).get('button').attributes('aria-expanded')).toBe('true')
  })
})
