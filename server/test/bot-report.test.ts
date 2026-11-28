import { describe, expect, it } from 'vitest'
import { summarizeScores } from '../src/bot/report'

describe('summarizeScores', () => {
  it('counts games at 1000 or more as passed and reports the spread', () => {
    expect(summarizeScores([1200, 800, 1000, 3000])).toEqual({
      games: 4,
      passed: 3,
      min: 800,
      median: 1100,
      max: 3000,
    })
  })

  it('takes the middle score of an odd count as the median', () => {
    expect(summarizeScores([5, 1, 3]).median).toBe(3)
  })
})
