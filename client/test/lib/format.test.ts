import { describe, expect, it } from 'vitest'
import { formatCompact, formatNumber } from '../../src/lib/format'

describe('formatNumber', () => {
  it('adds thousands separators', () => {
    expect(formatNumber(166)).toBe('166')
    expect(formatNumber(12345)).toBe('12,345')
  })
})

describe('formatCompact', () => {
  it.each([
    [9870, '9,870'],
    [9999, '9,999'],
    [10000, '10K'],
    [12345, '12.3K'],
    [99999, '100K'],
    [123456, '123K'],
    [1234567, '1.23M'],
  ])('formats %d as %s', (value, expected) => {
    expect(formatCompact(value)).toBe(expected)
  })
})
