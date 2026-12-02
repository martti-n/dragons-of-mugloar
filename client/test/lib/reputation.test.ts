import { describe, expect, it } from 'vitest'
import type { Reputation } from '../../src/api/types'
import {
  addReputation,
  changedGroups,
  formatSigned,
  isNearTraps,
  STARTING_REPUTATION,
  signTone,
} from '../../src/lib/reputation'

const reputation = (people: number, state: number, underworld: number): Reputation => ({
  people,
  state,
  underworld,
})

describe('reputation helpers', () => {
  it('adds without float drift', () => {
    const total = Array.from({ length: 10 }).reduce<Reputation>(
      (sum) => addReputation(sum, reputation(0.1, 0, 0)),
      STARTING_REPUTATION,
    )

    expect(total.people).toBe(1)
  })

  it('formats signed values with a real minus sign', () => {
    expect([1, 0.1, -2, 0, 4.3].map(formatSigned)).toEqual(['+1', '+0.1', '−2', '0', '+4.3'])
  })

  it('names the direction of a value', () => {
    expect([2, -0.1, 0].map(signTone)).toEqual(['up', 'down', 'none'])
  })

  it('lists only the groups that change, in order', () => {
    expect(changedGroups(reputation(1, -2, 0))).toEqual([
      { label: 'People', value: 1 },
      { label: 'State', value: -2 },
    ])
  })

  it('warns from State −8', () => {
    expect(isNearTraps(reputation(0, -8, 0))).toBe(true)
    expect(isNearTraps(reputation(0, -7.9, 0))).toBe(false)
  })
})
