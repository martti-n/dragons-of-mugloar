import { describe, expect, it } from 'vitest'
import { reputationChange } from '../../src/game/reputation'

const effect = (message: string) =>
  reputationChange({ adId: 'a1', message, reward: 10, expiresIn: 5, probability: 'Sure thing' })

describe('reputationChange', () => {
  it.each([
    ['Steal super awesome diamond pot from the baker', { people: 0, state: 0, underworld: 0 }],
    [
      'Steal beer mug delivery to Cam Belanger and share some of the profits with the people.',
      { people: 1, state: -2, underworld: 0 },
    ],
    ['Infiltrate The Guild of Smiths', { people: 0, state: 2, underworld: -1 }],
    [
      'Investigate Lord Byron and their relations with the Duchess',
      { people: -0.1, state: 1, underworld: 0 },
    ],
    [
      'Create an advertisement campaign for Zdeno Robertson to promote their dog based business',
      { people: 1, state: 0, underworld: 0 },
    ],
    [
      'Help Nikodim Thornton to write their biographical novel about their difficulties with a deranged chicken',
      { people: 1, state: 0, underworld: 0 },
    ],
    [
      'Help Russel Hathaway to transport a magic water to peninsula in Lightgannon',
      { people: 0.3, state: 0, underworld: 0 },
    ],
    [
      'Help Ann Lee to reach an agreement with Bob Smith on the matters of disputed cat',
      { people: 0.2, state: 0, underworld: 0 },
    ],
    [
      'Escort Sammy Stock to savannah in Everscale where they can meet with their long lost horse',
      { people: 0.1, state: 0, underworld: 0 },
    ],
    ['Rescue Tom from the evil wizard', { people: 0.1, state: 0, underworld: 0 }],
    ['Help Cayetana Mathewson to fix their clothes', { people: 0.1, state: 0, underworld: 0 }],
    ['Help Ivo Lind to clean their potatoes', { people: 0.1, state: 0, underworld: 0 }],
    [
      'Help Hanifa Kingsley to sell an unordinary pot on the local market',
      { people: 0.1, state: 0, underworld: 0 },
    ],
    ['Help defending Penport from the intruders', { people: 0, state: 0, underworld: 0 }],
  ])('rates "%s"', (message, expected) => {
    expect(effect(message)).toEqual(expected)
  })

  it('rates "Steal … from" apart from "Steal … delivery to"', () => {
    expect(effect('Steal the golden horn from Mr Fox')).toEqual({
      people: 1,
      state: -1,
      underworld: 0,
    })
  })

  it('returns null for an unknown message', () => {
    expect(effect('Bake a cake for the king')).toBeNull()
  })
})
