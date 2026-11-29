import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api, ApiError } from '../api/client'
import type { Ad, Game, ShopItem } from '../api/types'
import { clearSnapshot, loadSnapshot, saveSnapshot } from './snapshot'

export type Status = 'idle' | 'loading' | 'playing' | 'gameOver'

export interface ActionResult {
  success: boolean
  message: string
}

export const useGameStore = defineStore('game', () => {
  const status = ref<Status>('idle')
  const error = ref<string | null>(null)
  const game = ref<Game | null>(null)
  const ads = ref<Ad[]>([])
  const shop = ref<ShopItem[]>([])
  const lastResult = ref<ActionResult | null>(null)

  const isBusy = computed(() => status.value === 'loading')

  /** Runs one request sequence at a time and turns its outcome into a status. */
  async function run(task: () => Promise<void>) {
    if (isBusy.value) return

    status.value = 'loading'
    error.value = null

    try {
      await task()
      status.value = 'playing'
    } catch (err) {
      handleError(err)
    }

    if (status.value === 'playing' && game.value) {
      saveSnapshot({ game: game.value, shop: shop.value })
    }
  }

  function handleError(err: unknown) {
    const code = err instanceof ApiError ? err.code : null

    if (code === 'GAME_OVER') {
      status.value = 'gameOver'
      clearSnapshot()

      return
    }

    if (code === 'GAME_NOT_FOUND') {
      game.value = null
      clearSnapshot()
    }

    error.value = err instanceof ApiError ? err.message : 'Something went wrong'
    status.value = game.value ? 'playing' : 'idle'
  }

  /** Every action changes the ad list, and the shop is loaded once per game. */
  async function refresh() {
    if (!game.value) return

    const { gameId } = game.value

    if (shop.value.length === 0) shop.value = await api.getShop(gameId)
    ads.value = await api.getAds(gameId)
  }

  /** An action spends a turn even when its request fails, so the ads are refetched either way. */
  async function act(action: (gameId: string) => Promise<void>) {
    if (status.value !== 'playing' || !game.value) return

    const { gameId } = game.value

    lastResult.value = null
    await run(async () => {
      try {
        await action(gameId)
      } finally {
        await refresh()
      }
    })
  }

  async function start() {
    await run(async () => {
      clearSnapshot()
      game.value = null
      ads.value = []
      shop.value = []
      lastResult.value = null
      game.value = await api.startGame()
      await refresh()
    })
  }

  async function restore() {
    const snapshot = loadSnapshot()

    if (!snapshot) return

    game.value = snapshot.game
    shop.value = snapshot.shop
    await run(refresh)
  }

  const solve = (adId: string) =>
    act(async (gameId) => {
      const { success, message, lives, gold, score, turn } = await api.solveAd(gameId, adId)

      game.value = { ...game.value!, lives, gold, score, turn }
      lastResult.value = { success, message }
    })

  const buy = (itemId: string) =>
    act(async (gameId) => {
      const { shoppingSuccess, lives, gold, level, turn } = await api.buyItem(gameId, itemId)
      const name = shop.value.find((item) => item.id === itemId)?.name ?? itemId

      game.value = { ...game.value!, lives, gold, level, turn }
      lastResult.value = {
        success: shoppingSuccess,
        message: shoppingSuccess ? `Bought ${name}` : `Could not buy ${name}`,
      }
    })

  const retry = () => run(refresh)

  function dismissError() {
    error.value = null
  }

  return {
    status,
    error,
    game,
    ads,
    shop,
    lastResult,
    isBusy,
    start,
    restore,
    solve,
    buy,
    retry,
    dismissError,
  }
})
