import { mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import GameBar from '../../src/components/GameBar.vue'
import { useGameStore } from '../../src/stores/game'

function mountBar() {
  const store = useGameStore()

  store.status = 'playing'
  store.game = { gameId: 'g1', lives: 3, gold: 166, level: 0, score: 12345, turn: 2 }

  return mount(GameBar, { props: { shopId: 'shop', shopOpen: false }, attachTo: document.body })
}

const statValue = (wrapper: VueWrapper, label: string) => {
  const stat = wrapper.findAll('dl > div').find((item) => item.get('dt').text() === label)

  if (!stat) {
    throw new Error(`No ${label} stat`)
  }

  return stat.get('dd')
}

describe('GameBar', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('shortens large numbers and keeps the exact value for screen readers and hover', () => {
    const score = statValue(mountBar(), 'Score')

    expect(score.get('[aria-hidden="true"]').text()).toBe('12.3K')
    expect(score.get('.sr-only').text()).toBe('12,345')
    expect(score.attributes('title')).toBe('12,345')
  })

  it('shows small numbers exactly without extra text', () => {
    const gold = statValue(mountBar(), 'Gold')

    expect(gold.text()).toBe('166')
    expect(gold.find('.sr-only').exists()).toBe(false)
    expect(gold.attributes('title')).toBeUndefined()
  })
})
