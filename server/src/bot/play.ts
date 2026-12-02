import type { EvaluatedAd } from '../evaluator'
import type { GameApi } from '../game-api/client'
import { GameApiError } from '../game-api/errors'
import type { BuyResult, ShopItem, SolveResult } from '../schemas/game-api'
import { chooseAd, choosePurchase, stateChange } from './strategy'

/** The longest measured game took about 250 turns; a game still running here means a bug. */
export const MAX_TURNS = 1000

export type TurnEvent =
  | { type: 'solve'; ad: EvaluatedAd; result: SolveResult }
  | { type: 'buy'; item: ShopItem; result: BuyResult }

export async function playGame(
  api: GameApi,
  { buyItems }: { buyItems: boolean },
  onTurn: (event: TurnEvent) => void = () => {},
) {
  const game = await api.startGame()
  const { gameId, lives: startingLives } = game
  const shop = await api.getShop(gameId)
  /** State reputation, added up from successful solves: reading it would cost a turn. */
  let state = 0

  try {
    while (game.lives > 0) {
      if (game.turn >= MAX_TURNS) {
        throw new Error(`Still alive after ${game.turn} turns`)
      }

      const item = choosePurchase({ ...game, startingLives }, shop, buyItems)

      if (item) {
        const result = await api.buyItem(gameId, item.id)

        if (!result.shoppingSuccess) {
          throw new Error(`Buying ${item.id} failed with ${game.gold} gold`)
        }

        Object.assign(game, result)
        onTurn({ type: 'buy', item, result })
        continue
      }

      const ad = chooseAd(await api.getAds(gameId), state)

      if (!ad) {
        throw new Error('No ads to solve')
      }

      const result = await api.solveAd(gameId, ad.adId)

      Object.assign(game, result)

      if (result.success) {
        state += stateChange(ad)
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
