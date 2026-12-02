import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ItemEffect, ShopItem } from '../../src/api/types'
import IconItem from '../../src/components/icons/IconItem.vue'
import ShopPanel from '../../src/components/ShopPanel.vue'
import { useGameStore } from '../../src/stores/game'

const life: ItemEffect = { type: 'lives', amount: 1 }
const oneLevel: ItemEffect = { type: 'levels', amount: 1 }
const twoLevels: ItemEffect = { type: 'levels', amount: 2 }

const item = (id: string, name: string, cost: number, effect: ItemEffect | null): ShopItem => ({
  id,
  name,
  cost,
  effect,
})

const shop = [
  item('cs', 'Claw Sharpening', 100, oneLevel),
  item('hpot', 'Healing potion', 50, life),
  item('ch', 'Claw Honing', 300, twoLevels),
  item('gas', 'Gasoline', 100, oneLevel),
]

function mountShop(items: ShopItem[], gold = 180) {
  const store = useGameStore()

  store.status = 'playing'
  store.game = { gameId: 'g1', lives: 3, gold, level: 0, score: 0, turn: 0 }
  store.shop = items

  return { wrapper: mount(ShopPanel), store }
}

const headings = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll('h3').map((heading) => heading.text())

const rowNames = (wrapper: ReturnType<typeof mount>) =>
  wrapper
    .findAll('li')
    .map((row) => row.get('button').attributes('aria-label')?.replace('Buy ', ''))

const price = (wrapper: ReturnType<typeof mount>, text: string) =>
  wrapper.findAll('span').find((span) => span.text() === text)

describe('ShopPanel', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('groups items by what they do, in a fixed order, with their price', () => {
    const { wrapper } = mountShop(shop)
    const groups = wrapper.findAll('section section')

    expect(groups.map((group) => [group.get('h3').text(), group.get('h3 + span').text()])).toEqual([
      ['Heal · +1 life', '50 gold'],
      ['+1 level', '100 gold'],
      ['+2 levels', '300 gold'],
    ])
  })

  it('keeps the shop order inside a group', () => {
    const { wrapper } = mountShop(shop)

    expect(rowNames(wrapper)).toEqual([
      'Healing potion',
      'Claw Sharpening',
      'Gasoline',
      'Claw Honing',
    ])
  })

  it('puts items with an unknown effect last, under Other', () => {
    const { wrapper } = mountShop([...shop, item('odd', 'Odd thing', 70, null)])

    expect(headings(wrapper).at(-1)).toBe('Other')
    expect(rowNames(wrapper).at(-1)).toBe('Odd thing')
  })

  it('shows no Other group when every effect is known', () => {
    expect(headings(mountShop(shop).wrapper)).not.toContain('Other')
  })

  it('gives an item it does not know a fallback icon in its group', () => {
    const { wrapper } = mountShop([item('new', 'New thing', 100, oneLevel)])

    expect(headings(wrapper)).toEqual(['+1 level'])
    expect(wrapper.get('li').findComponent(IconItem).exists()).toBe(true)
  })

  it('disables what the player cannot afford and marks that price', () => {
    const { wrapper } = mountShop(shop, 180)
    const buy = (name: string) => wrapper.get(`button[aria-label="Buy ${name}"]`)

    expect(buy('Claw Honing').attributes('disabled')).toBeDefined()
    expect(buy('Gasoline').attributes('disabled')).toBeUndefined()
    expect(price(wrapper, '300 gold')?.classes()).toContain('text-danger')
    expect(price(wrapper, '100 gold')?.classes()).not.toContain('text-danger')
  })

  it('buys the item', async () => {
    const { wrapper, store } = mountShop(shop)
    const buy = vi.spyOn(store, 'buy').mockResolvedValue()

    await wrapper.get('button[aria-label="Buy Gasoline"]').trigger('click')

    expect(buy).toHaveBeenCalledWith('gas')
  })
})
