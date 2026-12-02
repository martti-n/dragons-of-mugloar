import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api, ApiError } from '../api/client'
import type { Ad, Game, Reputation, ShopItem } from '../api/types'
import { addPurchase, STARTING_STATS, type DragonStats } from '../lib/dragonStats'
import { addReputation, STARTING_REPUTATION } from '../lib/reputation'
import { clearSnapshot, loadSnapshot, saveSnapshot } from './snapshot'

type Status = 'idle' | 'playing' | 'gameOver'

export const GOAL_SCORE = 1000

export interface ActionResult {
  success: boolean
  message: string
}

interface PendingAction {
  action: 'solve' | 'buy' | 'reputation'
  id: string
}

export const useGameStore = defineStore('game', () => {
  const status = ref<Status>('idle')
  const error = ref<string | null>(null)
  const game = ref<Game | null>(null)
  const ads = ref<Ad[]>([])
  const shop = ref<ShopItem[]>([])
  const reputation = ref<Reputation>(STARTING_REPUTATION)
  const reputationCheckedTurn = ref<number | null>(null)
  const stats = ref<DragonStats>(STARTING_STATS)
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
    reputation.value = STARTING_REPUTATION
    reputationCheckedTurn.value = null
    stats.value = STARTING_STATS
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
      saveSnapshot({
        game: game.value,
        shop: shop.value,
        reputation: reputation.value,
        reputationCheckedTurn: reputationCheckedTurn.value,
        stats: stats.value,
      })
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
      reputation.value = STARTING_REPUTATION
      reputationCheckedTurn.value = null
      stats.value = STARTING_STATS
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
    reputation.value = snapshot.reputation
    reputationCheckedTurn.value = snapshot.reputationCheckedTurn
    stats.value = snapshot.stats ?? STARTING_STATS
    status.value = 'playing'
    await run(loadAds)
  }

  async function solve(adId: string) {
    const effect = ads.value.find((ad) => ad.adId === adId)?.reputation

    await act({ action: 'solve', id: adId }, async (current) => {
      const { success, message, lives, gold, score, turn } = await api.solveAd(current.gameId, adId)

      game.value = { ...current, lives, gold, score, turn }
      lastResult.value = { success, message }

      if (success && effect) {
        reputation.value = addReputation(reputation.value, effect)
      }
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

      if (shoppingSuccess) {
        stats.value = addPurchase(stats.value, itemId)
      }

      lastResult.value = {
        success: shoppingSuccess,
        message: shoppingSuccess ? `Bought ${name}` : `Could not buy ${name}`,
      }
    })
  }

  /** The answer has no turn number, but checking spends one. */
  async function checkReputation() {
    await act({ action: 'reputation', id: 'reputation' }, async (current) => {
      const checked = await api.checkReputation(current.gameId)
      const turn = current.turn + 1

      game.value = { ...current, turn }
      reputation.value = checked
      reputationCheckedTurn.value = turn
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
    reputation,
    reputationCheckedTurn,
    stats,
    lastResult,
    pending,
    isBusy,
    activeGame,
    isPending,
    start,
    restore,
    solve,
    buy,
    checkReputation,
    reload,
    dismissError,
  }
})
