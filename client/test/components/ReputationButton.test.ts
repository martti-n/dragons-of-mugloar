import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Reputation } from '../../src/api/types'
import ReputationButton from '../../src/components/ReputationButton.vue'
import { useGameStore } from '../../src/stores/game'

const ALERT = 'At State −10 traps start to appear. Infiltrate and Investigate ads raise State.'

function mountButton(reputation: Reputation, checkedTurn: number | null = null) {
  const store = useGameStore()

  store.status = 'playing'
  store.game = { gameId: 'g1', lives: 3, gold: 0, level: 0, score: 0, turn: 41 }
  store.reputation = reputation
  store.reputationCheckedTurn = checkedTurn

  const wrapper = mount(ReputationButton, { attachTo: document.body })

  return { wrapper, store }
}

async function opened(reputation: Reputation, checkedTurn: number | null = null) {
  const mounted = mountButton(reputation, checkedTurn)

  await mounted.wrapper.get('button[title="Reputation"]').trigger('click')

  return mounted
}

const nearTraps = { people: 4.3, state: -8, underworld: 0 }
const safe = { people: 4.3, state: -7.9, underworld: 0 }

describe('ReputationButton', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('flags the button only from State −8', () => {
    const label = (reputation: Reputation) =>
      mountButton(reputation).wrapper.get('button[title="Reputation"]').attributes('aria-label')

    expect(label(safe)).toBe('Reputation')
    expect(label(nearTraps)).toBe('Reputation, needs attention')
  })

  it('shows every group with its signed value', async () => {
    const { wrapper } = await opened(nearTraps)
    const panel = wrapper.get('[role="dialog"]')

    expect(panel.text()).toContain('People')
    expect(panel.text()).toContain('+4.3')
    expect(panel.text()).toContain('−8')
    expect(panel.text()).toContain('Underworld')
    expect(panel.findAll('.text-danger').some((value) => value.text() === '−8')).toBe(true)
  })

  it('warns near −10 only', async () => {
    expect((await opened(nearTraps)).wrapper.text()).toContain(ALERT)
    expect((await opened(safe)).wrapper.text()).not.toContain(ALERT)
  })

  it('says where the numbers come from', async () => {
    expect((await opened(safe)).wrapper.text()).toContain('Estimated from your solves.')
    expect((await opened(safe, 41)).wrapper.text()).toContain(
      'Checked on turn 41, plus your solves since.',
    )
  })

  it('checks the reputation on request', async () => {
    const { wrapper, store } = await opened(safe)
    const check = vi.spyOn(store, 'checkReputation').mockResolvedValue()

    await wrapper.get('[role="dialog"] button').trigger('click')

    expect(wrapper.get('[role="dialog"] button').text()).toBe('Check now (costs 1 turn)')
    expect(check).toHaveBeenCalled()
  })

  it('cannot check while another action runs', async () => {
    const { wrapper, store } = await opened(safe)

    store.isBusy = true
    await wrapper.vm.$nextTick()

    expect(wrapper.get('[role="dialog"] button').attributes('disabled')).toBeDefined()
  })

  it('shows the check in progress', async () => {
    const { wrapper, store } = await opened(safe)

    store.pending = { action: 'reputation', id: 'reputation' }
    await wrapper.vm.$nextTick()

    expect(wrapper.get('[role="dialog"] button').text()).toBe('Checking…')
  })
})
