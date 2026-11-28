import { evaluateAds } from './evaluator'
import type { GameApi } from './game-api/client'
import { GameApiError } from './game-api/errors'

/** What the routes need from the game API, shaped for the screen: evaluated ads after every action. */
export class GameService {
  constructor(private readonly gameApi: GameApi) {}

  async startGame() {
    const game = await this.gameApi.startGame()

    return { game, ads: await this.getAds(game.gameId) }
  }

  async getAds(gameId: string) {
    return evaluateAds(await this.gameApi.getAds(gameId))
  }

  getShop(gameId: string) {
    return this.gameApi.getShop(gameId)
  }

  async solveAd(gameId: string, adId: string) {
    const result = await this.gameApi.solveAd(gameId, adId)

    return { result, ads: await this.adsAfterAction(gameId) }
  }

  async buyItem(gameId: string, itemId: string) {
    const result = await this.gameApi.buyItem(gameId, itemId)

    return { result, ads: await this.adsAfterAction(gameId) }
  }

  /** The action that ends the game still returns its result (it holds the final score), with no ads. */
  private async adsAfterAction(gameId: string) {
    try {
      return await this.getAds(gameId)
    } catch (error) {
      if (error instanceof GameApiError && error.code === 'GAME_OVER') {
        return []
      }

      throw error
    }
  }
}
