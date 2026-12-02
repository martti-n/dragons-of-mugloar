const COMPACT_FROM = 10_000

const exact = new Intl.NumberFormat('en-US')
const compact = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumSignificantDigits: 3,
})

export function formatNumber(value: number) {
  return exact.format(value)
}

export function formatCompact(value: number) {
  return value < COMPACT_FROM ? formatNumber(value) : compact.format(value)
}
