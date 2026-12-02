import type { Reputation } from '../api/types'

export const STARTING_REPUTATION: Reputation = { people: 0, state: 0, underworld: 0 }

export const REPUTATION_GROUPS = [
  { key: 'people', label: 'People' },
  { key: 'state', label: 'State' },
  { key: 'underworld', label: 'Underworld' },
] as const satisfies { key: keyof Reputation; label: string }[]

/** Traps fill the board from State −10. One Steal ad (State −2) away from it, warn. */
export const STATE_WARNING_LEVEL = -8

/** The game counts in tenths; rounding keeps 0.1 + 0.2 from showing as 0.30000000000000004. */
const roundTenth = (value: number) => Math.round(value * 10) / 10

export function addReputation(a: Reputation, b: Reputation): Reputation {
  return {
    people: roundTenth(a.people + b.people),
    state: roundTenth(a.state + b.state),
    underworld: roundTenth(a.underworld + b.underworld),
  }
}

export function formatSigned(value: number) {
  const rounded = roundTenth(value)

  if (rounded > 0) {
    return `+${rounded}`
  }

  return rounded < 0 ? `−${-rounded}` : '0'
}

export function signTone(value: number) {
  const rounded = roundTenth(value)

  if (rounded > 0) {
    return 'up'
  }

  return rounded < 0 ? 'down' : 'none'
}

export function changedGroups(reputation: Reputation) {
  return REPUTATION_GROUPS.filter(({ key }) => roundTenth(reputation[key]) !== 0).map(
    ({ key, label }) => ({ label, value: reputation[key] }),
  )
}

export function isNearTraps(reputation: Reputation) {
  return reputation.state <= STATE_WARNING_LEVEL
}
