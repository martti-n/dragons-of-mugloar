import { parseArgs } from 'node:util'
import { z } from 'zod'
import { config } from '../config'
import { LIFE_PENALTY } from '../evaluator'
import { GameApiClient } from '../game-api/client'
import { playGame, type TurnEvent } from './play'
import { summarizeScores, TARGET_SCORE } from './report'

const MAX_GAMES = 100
const USAGE = `usage: npm run bot -- [--games <1-${MAX_GAMES}>] [--life-penalty <0 or more>] [--no-items]`

function parseOptions() {
  try {
    const { values } = parseArgs({
      options: {
        games: { type: 'string', default: '1' },
        'life-penalty': { type: 'string', default: String(LIFE_PENALTY) },
        items: { type: 'boolean', default: true },
      },
      allowNegative: true,
    })

    return {
      games: z.coerce.number().int().min(1).max(MAX_GAMES).parse(values.games),
      lifePenalty: z.coerce.number().int().min(0).parse(values['life-penalty']),
      buyItems: values.items,
    }
  } catch {
    console.error(USAGE)
    process.exit(1)
  }
}

const { games, buyItems, lifePenalty } = parseOptions()
const api = new GameApiClient({
  baseUrl: config.GAME_API_URL,
  timeoutMs: config.GAME_API_TIMEOUT_MS,
})

const scores: number[] = []
const labels = new Map<string, { samples: number; successes: number }>()

function logTurn(event: TurnEvent) {
  const { lives, gold, turn } = event.result

  if (event.type === 'buy') {
    console.log(`turn ${turn}: bought ${event.item.name}, lives ${lives}, gold ${gold}`)

    return
  }

  const { ad, result } = event

  console.log(
    `turn ${turn}: ${result.success ? 'solved' : 'failed'} "${ad.probability}" for ${ad.reward}, ` +
      `lives ${lives}, gold ${gold}, score ${result.score}`,
  )
}

function countLabel(event: TurnEvent) {
  if (event.type === 'solve') {
    const label = labels.get(event.ad.probability) ?? { samples: 0, successes: 0 }

    labels.set(event.ad.probability, {
      samples: label.samples + 1,
      successes: label.successes + (event.result.success ? 1 : 0),
    })
  }
}

for (let game = 1; game <= games; game++) {
  try {
    const result = await playGame(
      api,
      { buyItems, lifePenalty },
      games === 1 ? logTurn : countLabel,
    )

    scores.push(result.score)
    console.log(
      `game ${game}/${games}: score ${result.score}, ${result.turns} turns, level ${result.level}`,
    )
  } catch (error) {
    scores.push(0)
    console.error(`game ${game}/${games} stopped: ${String(error)}`)
  }
}

if (games > 1) {
  const { passed, min, median, max } = summarizeScores(scores)

  console.log(
    `\n${passed}/${games} games reached ${TARGET_SCORE} (items ${buyItems ? 'on' : 'off'}, life penalty ${lifePenalty})`,
  )

  console.log(`scores: min ${min}, median ${median}, max ${max}\n`)

  for (const [label, { samples, successes }] of labels) {
    console.log(
      `${label.padEnd(20)} ${Math.round((successes / samples) * 100)}% (${successes}/${samples})`,
    )
  }
}
