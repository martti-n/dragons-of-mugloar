import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api, ApiError } from '../api/client'
import type { Ad, Game, ShopItem } from '../api/types'
import { clearSnapshot, loadSnapshot, saveSnapshot } from './snapshot'

/** The phase of the game. Whether a request is running is tracked separately, in `isBusy`. */
type Status = 'idle' | 'playing' | 'gameOver'

export interface ActionResult {
  success: boolean
  message: string
}

/** The action in flight, so the UI can mark the button that started it. */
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

  /** The game in play, or null on the start and game-over screens. */
  const activeGame = computed(() => (status.value === 'playing' ? game.value : null))

  /** Whether this ad or item started the running action, so only its own button shows it. */
  const isPending = (action: PendingAction['action'], id: string) =>
    pending.value?.action === action && pending.value.id === id

  function reset() {
    status.value = 'idle'
    game.value = null
    ads.value = []
    shop.value = []
    lastResult.value = null
  }

  /**
   * Runs one request sequence at a time and turns a failure into an error or a new status.
   * Clears the pending action when done. While a game is being played, it also saves the
   * snapshot for reloads.
   */
  async function run(task: () => Promise<void>) {
    if (isBusy.value) return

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
      // Not a server error, so a bug in our code: keep it visible in the console.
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

  /** Every action changes the ad list. The shop is loaded once, when the game starts. */
  async function loadAds() {
    if (!game.value) return

    ads.value = await api.getAds(game.value.gameId)
  }

  /** An action spends a turn even when its request fails, so the ads are refetched either way. */
  async function act(pendingAction: PendingAction, action: (current: Game) => Promise<void>) {
    const current = game.value

    // Checked here as well as in `run`, so a second click cannot replace `pending` of the first.
    if (isBusy.value || status.value !== 'playing' || !current) return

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

  /**
   * Loads the whole new game before replacing the current one, so the screen changes once. If a
   * request fails, the current game stays. `run` saves the new game's snapshot over the old one.
   */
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

    if (!snapshot) return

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

  /** Reloads the board after an error, without repeating the action: it may already have run. */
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
