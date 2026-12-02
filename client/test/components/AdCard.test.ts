import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Ad } from '../../src/api/types'
import AdCard from '../../src/components/AdCard.vue'
import BasePill from '../../src/components/ui/BasePill.vue'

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

/** The paragraph whose text starts with `start`, such as the expected value or reputation line. */
const paragraph = (wrapper: ReturnType<typeof mountCard>, start: string) =>
  wrapper.findAll('p').find((p) => p.text().startsWith(start))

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

  it('marks the recommended ad in its border, not with a pill', () => {
    const recommended = mountCard({ recommended: true })

    expect(recommended.get('article').classes()).toEqual(
      expect.arrayContaining(['ring-2', 'ring-accent']),
    )

    expect(recommended.text()).toContain('Recommended')
    expect(recommended.findAllComponents(BasePill).map((pill) => pill.text())).not.toContain(
      'Recommended',
    )

    expect(mountCard().get('article').classes()).not.toContain('ring-accent')
  })

  it.each([
    [61.4, 'expected +61', 'text-success'],
    [-115.2, 'expected −115', 'text-danger'],
  ])('shows an expected value of %d as "%s"', (expectedValue, text, tone) => {
    const value = paragraph(mountCard({ expectedValue }), 'expected')

    expect(value?.text()).toBe(text)
    expect(value?.get('span').classes()).toContain(tone)
  })

  it('lists the reputation groups an ad changes', () => {
    const card = mountCard({ reputation: { people: 1, state: -2, underworld: 0 } })
    const line = paragraph(card, 'Reputation')
    const value = (label: string) => line?.findAll('span').find((span) => span.text() === label)

    expect(value('People +1')?.classes()).toContain('text-success')
    expect(value('State −2')?.classes()).toContain('text-danger')
    expect(line?.text()).not.toContain('Underworld')
  })

  it.each([
    ['an unknown', null],
    ['no', { people: 0, state: 0, underworld: 0 }],
  ])('shows no reputation line for %s effect', (_, reputation) => {
    expect(paragraph(mountCard({ reputation }), 'Reputation')).toBeUndefined()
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
