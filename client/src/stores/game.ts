import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api, ApiError } from '../api/client'
import type { Ad, Game, ShopItem } from '../api/types'
import { clearSnapshot, loadSnapshot, saveSnapshot } from './snapshot'

type Status = 'idle' | 'playing' | 'gameOver'

export const GOAL_SCORE = 1000

export interface ActionResult {
  success: boolean
  message: string
}

interface PendingAction {
  action: 'solve' | 'buy'
  id: string
}

export const useGameStore = defineStore('game', () => {
  const status = ref<Status>('idle')
  const error = ref<string | null>(null)
  const game = ref<Game | null>(null)
  const ads = ref<Ad[]>([])
  const shop = ref<ShopItem[]>([])
  const lastResult = ref<ActionResult | null>(null)
  const pending = ref<PendingAction | null>(null)
  const isBusy = ref(false)

  const activeGame = computed(() => (status.value === 'playing' ? game.value : null))

  const isPending = (action: PendingAction['action'], id: string) =>
    pending.value?.action === action && pending.value.id === id

  function reset() {
    status.value = 'idle'
    game.value = null
    ads.value = []
    shop.value = []
    lastResult.value = null
  }

  async function run(task: () => Promise<void>) {
    if (isBusy.value) {
      return
    }

    isBusy.value = true
    error.value = null

    try {
      await task()
    } catch (err) {
      handleError(err)
    } finally {
      isBusy.value = false
      pending.value = null
    }

    if (status.value === 'playing' && game.value) {
      saveSnapshot({ game: game.value, shop: shop.value })
    }
  }

  function handleError(err: unknown) {
    if (!(err instanceof ApiError)) {
      console.error(err)
      error.value = 'Something went wrong'

      return
    }

    if (err.code === 'GAME_OVER') {
      status.value = 'gameOver'
      clearSnapshot()

      return
    }

    if (err.code === 'GAME_NOT_FOUND') {
      reset()
      clearSnapshot()
    }

    error.value = err.message
  }

  async function loadAds() {
    if (!game.value) {
      return
    }

    ads.value = await api.getAds(game.value.gameId)
  }

  /** An action spends a turn even when its request fails, so the ads are refetched either way. */
  async function act(pendingAction: PendingAction, action: (current: Game) => Promise<void>) {
    const current = game.value

    /** Also checked in `run`, but here so a second click cannot replace the first `pending`. */
    if (isBusy.value || status.value !== 'playing' || !current) {
      return
    }

    lastResult.value = null
    pending.value = pendingAction

    await run(async () => {
      try {
        await action(current)
      } finally {
        await loadAds()
      }
    })
  }

  async function start() {
    await run(async () => {
      const newGame = await api.startGame()
      const [newShop, newAds] = await Promise.all([
        api.getShop(newGame.gameId),
        api.getAds(newGame.gameId),
      ])

      game.value = newGame
      shop.value = newShop
      ads.value = newAds
      lastResult.value = null
      status.value = 'playing'
    })
  }

  async function restore() {
    const snapshot = loadSnapshot()

    if (!snapshot) {
      return
    }

    game.value = snapshot.game
    shop.value = snapshot.shop
    status.value = 'playing'
    await run(loadAds)
  }

  async function solve(adId: string) {
    await act({ action: 'solve', id: adId }, async (current) => {
      const { success, message, lives, gold, score, turn } = await api.solveAd(current.gameId, adId)

      game.value = { ...current, lives, gold, score, turn }
      lastResult.value = { success, message }
    })
  }

  async function buy(itemId: string) {
    await act({ action: 'buy', id: itemId }, async (current) => {
      const { shoppingSuccess, lives, gold, level, turn } = await api.buyItem(
        current.gameId,
        itemId,
      )

      const name = shop.value.find((item) => item.id === itemId)?.name ?? itemId

      game.value = { ...current, lives, gold, level, turn }
      lastResult.value = {
        success: shoppingSuccess,
        message: shoppingSuccess ? `Bought ${name}` : `Could not buy ${name}`,
      }
    })
  }

  async function reload() {
    await run(loadAds)
  }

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
    pending,
    isBusy,
    activeGame,
    isPending,
    start,
    restore,
    solve,
    buy,
    reload,
    dismissError,
  }
})
