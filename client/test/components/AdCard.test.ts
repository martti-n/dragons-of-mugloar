import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Ad } from '../../src/api/types'
import AdCard from '../../src/components/AdCard.vue'

const ad = (fields: Partial<Ad> = {}): Ad => ({
  adId: 'a1',
  message: 'Help the baker',
  reward: 40,
  expiresIn: 3,
  probability: 'Piece of cake',
  successRate: 0.97,
  expectedValue: 29.8,
  recommended: false,
  trap: false,
  reputation: null,
  ...fields,
})

const mountCard = (fields: Partial<Ad> = {}) => mount(AdCard, { props: { ad: ad(fields) } })

const labelPill = (fields: Partial<Ad>) =>
  mountCard(fields)
    .findAll('span')
    .find((span) => span.text() === fields.probability)

describe('AdCard', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('shows the reward, the success chance and the turns left', () => {
    const text = mountCard({ reward: 73, successRate: 0.91, expiresIn: 1 }).text()

    expect(text).toContain('73 gold')
    expect(text).toContain('91% success')
    expect(text).toContain('1 turn left')
  })

  it('marks only the recommended ad', () => {
    expect(mountCard({ recommended: true }).text()).toContain('Recommended')
    expect(mountCard({ recommended: false }).text()).not.toContain('Recommended')
  })

  it('warns about a trap only on a trapped ad', () => {
    const trapped = mountCard({ probability: 'Sure thing', reward: 150, trap: true })

    expect(trapped.find('p.text-danger').exists()).toBe(true)
    expect(mountCard().find('p.text-danger').exists()).toBe(false)
  })

  it('keeps the same trap warning for the same ad', () => {
    const warning = () => mountCard({ trap: true }).get('p.text-danger').text()

    expect(warning()).toBe(warning())
  })

  it.each([
    ['Piece of cake', 0.97, 'text-success'],
    ['Gamble', 0.66, 'text-warning'],
    ['Risky', 0.38, 'text-danger'],
    ['Sure thing', 0, 'text-danger'],
  ])('colours "%s" at %f by its risk', (probability, successRate, tone) => {
    expect(labelPill({ probability, successRate })?.classes()).toContain(tone)
  })
})
