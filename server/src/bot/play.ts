import type { EvaluatedAd } from '../game/evaluator'
import type { GameApi } from '../game-api/client'
import { GameApiError } from '../game-api/errors'
import type { BuyResult, ShopItem, SolveResult } from '../schemas/game-api'
import { type BotOptions, chooseAd, choosePurchase, stateChange } from './strategy'

/** Where a game stops if it is still going; `maxTurns` overrides it. */
export const MAX_TURNS = 300

export type TurnEvent =
  | { type: 'solve'; ad: EvaluatedAd; result: SolveResult }
  | { type: 'buy'; item: ShopItem; result: BuyResult }

export async function playGame(
  api: GameApi,
  options: BotOptions,
  onTurn: (event: TurnEvent) => void = () => {},
) {
  const game = await api.startGame()
  const { gameId, lives: startingLives } = game
  const shop = await api.getShop(gameId)
  const { maxTurns = MAX_TURNS } = options

  /** Added up from successful solves: reading it would cost a turn. */
  let stateReputation = 0
  const bought: Record<string, number> = {}

  try {
    while (game.lives > 0 && game.turn < maxTurns) {
      const item = choosePurchase({ ...game, startingLives, bought }, shop, options)

      if (item) {
        const result = await api.buyItem(gameId, item.id)

        if (!result.shoppingSuccess) {
          throw new Error(`Buying ${item.id} failed with ${game.gold} gold`)
        }

        Object.assign(game, result)
        bought[item.id] = (bought[item.id] ?? 0) + 1
        onTurn({ type: 'buy', item, result })
        continue
      }

      const ad = chooseAd(await api.getAds(gameId), stateReputation)

      if (!ad) {
        throw new Error('No ads to solve')
      }

      const result = await api.solveAd(gameId, ad.adId)

      Object.assign(game, result)

      if (result.success) {
        stateReputation += stateChange(ad)
      }

      onTurn({ type: 'solve', ad, result })
    }
  } catch (error) {
    if (!(error instanceof GameApiError && error.code === 'GAME_OVER')) {
      throw error
    }
  }

  return { score: game.score, turns: game.turn, level: game.level }
}
