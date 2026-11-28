import type { EvaluatedAd } from '../evaluator'
import type { GameApiClient } from '../game-api/client'
import { GameApiError } from '../game-api/errors'
import type { BuyResult, ShopItem, SolveResult } from '../game-api/schemas'
import { chooseAd, choosePurchase } from './strategy'

export type GameApi = Pick<
  GameApiClient,
  'startGame' | 'getShop' | 'getAds' | 'solveAd' | 'buyItem'
>

export type TurnEvent =
  | { type: 'solve'; ad: EvaluatedAd; result: SolveResult }
  | { type: 'buy'; item: ShopItem; result: BuyResult }

/** Plays one game until no lives are left. A game over from the API ends it normally. */
export async function playGame(
  api: GameApi,
  { buyItems }: { buyItems: boolean },
  onTurn: (event: TurnEvent) => void = () => {},
) {
  const start = await api.startGame()
  const { gameId } = start
  let { lives, gold, level, score, turn } = start
  const shop = await api.getShop(gameId)
  const owned = new Set<string>()

  try {
    while (lives > 0) {
      const item = choosePurchase({ lives, gold, owned }, shop, buyItems)

      if (item) {
        const result = await api.buyItem(gameId, item.id)

        if (!result.shoppingSuccess) {
          throw new Error(`buying ${item.id} failed with ${gold} gold`)
        }

        ;({ lives, gold, level, turn } = result)
        owned.add(item.id)
        onTurn({ type: 'buy', item, result })
        continue
      }

      const ad = chooseAd(await api.getAds(gameId))

      if (!ad) {
        throw new Error('no ads to solve')
      }

      const result = await api.solveAd(gameId, ad.adId)

      ;({ lives, gold, score, turn } = result)
      onTurn({ type: 'solve', ad, result })
    }
  } catch (error) {
    if (!(error instanceof GameApiError && error.code === 'GAME_OVER')) {
      throw error
    }
  }

  return { score, turns: turn, level }
}
