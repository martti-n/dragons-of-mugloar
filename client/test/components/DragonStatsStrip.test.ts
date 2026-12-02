import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import DragonStatsStrip from '../../src/components/DragonStatsStrip.vue'
import { STARTING_STATS } from '../../src/lib/dragonStats'
import { useGameStore } from '../../src/stores/game'

function mountStrip() {
  const store = useGameStore()

  store.status = 'playing'
  store.game = { gameId: 'g1', lives: 3, gold: 0, level: 14, score: 0, turn: 30 }
  store.stats = { ...STARTING_STATS, claws: 8, books: 6 }

  return mount(DragonStatsStrip)
}

describe('DragonStatsStrip', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('shows each stat with its label, in order', () => {
    const items = mountStrip().findAll('li')
    const labels = ['Claws 8', 'Fuel 0', 'Plating 0', 'Books 6', 'Wings 0']

    expect(items.map((item) => item.get('.sr-only').text())).toEqual(labels)
    expect(items.map((item) => item.attributes('title'))).toEqual(labels)
    expect(items[0]?.get('[aria-hidden="true"]:not(svg)').text()).toBe('8')
  })

  it('marks the stats still at 0', () => {
    const danger = mountStrip()
      .findAll('li')
      .map((item) => item.classes().includes('text-danger'))

    expect(danger).toEqual([false, true, true, false, true])
  })
})
