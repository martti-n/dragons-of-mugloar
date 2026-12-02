import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from '../../src/api/client'
import type { Ad, Game, ShopItem } from '../../src/api/types'
import { STARTING_STATS } from '../../src/lib/dragonStats'
import { STARTING_REPUTATION } from '../../src/lib/reputation'
import { loadSnapshot, saveSnapshot, STORAGE_KEY } from '../../src/stores/snapshot'
import { useGameStore } from '../../src/stores/game'

vi.mock('../../src/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/api/client')>()),
  api: {
    startGame: vi.fn(),
    getAds: vi.fn(),
    getShop: vi.fn(),
    solveAd: vi.fn(),
    buyItem: vi.fn(),
    checkReputation: vi.fn(),
  },
}))

const game: Game = { gameId: 'g1', lives: 3, gold: 0, level: 0, score: 0, turn: 0 }
const shop: ShopItem[] = [
  { id: 'hpot', name: 'Healing potion', cost: 50, effect: { type: 'lives', amount: 1 } },
]

const ad = (adId: string): Ad => ({
  adId,
  message: `Ad ${adId}`,
  reward: 20,
  expiresIn: 5,
  probability: 'Piece of cake',
  successRate: 0.97,
  expectedReward: 10,
  recommended: false,
  trap: false,
  reputation: null,
})

const solved = { success: true, lives: 3, gold: 20, score: 20, turn: 1, message: 'Done' }
const gameOver = new ApiError('GAME_OVER', 'Game over')

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((settle) => (resolve = settle))

  return { promise, resolve }
}

async function startedStore() {
  const store = useGameStore()

  await store.start()
  vi.clearAllMocks()
  vi.mocked(api.getAds).mockResolvedValue([ad('a2')])

  return store
}

describe('game store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    sessionStorage.clear()
    vi.resetAllMocks()
    vi.mocked(api.startGame).mockResolvedValue(game)
    vi.mocked(api.getShop).mockResolvedValue(shop)
    vi.mocked(api.getAds).mockResolvedValue([ad('a1')])
  })

  it('starts a game and loads the shop and ads', async () => {
    const store = useGameStore()

    await store.start()

    expect(store.status).toBe('playing')
    expect(store.game).toEqual(game)
    expect(store.activeGame).toEqual(game)
    expect(store.shop).toEqual(shop)
    expect(store.ads).toEqual([ad('a1')])
    expect(loadSnapshot()).toEqual({
      game,
      shop,
      reputation: STARTING_REPUTATION,
      reputationCheckedTurn: null,
      stats: STARTING_STATS,
    })
  })

  it('merges a solve result into the game and refetches ads', async () => {
    vi.mocked(api.startGame).mockResolvedValue({ ...game, level: 2 })
    const store = await startedStore()

    vi.mocked(api.solveAd).mockResolvedValue(solved)

    await store.solve('a1')

    expect(api.solveAd).toHaveBeenCalledWith('g1', 'a1')
    expect(store.game).toEqual({ gameId: 'g1', lives: 3, gold: 20, level: 2, score: 20, turn: 1 })
    expect(store.lastResult).toEqual({ success: true, message: 'Done' })
    expect(api.getAds).toHaveBeenCalledTimes(1)
    expect(store.ads).toEqual([ad('a2')])
    expect(loadSnapshot()?.game.score).toBe(20)
  })

  it('exposes the action in flight until it settles', async () => {
    const store = await startedStore()

    vi.mocked(api.solveAd).mockResolvedValue(solved)

    const solving = store.solve('a1')

    expect(store.isPending('solve', 'a1')).toBe(true)
    expect(store.isPending('solve', 'a2')).toBe(false)
    expect(store.isPending('buy', 'a1')).toBe(false)

    await solving

    expect(store.isPending('solve', 'a1')).toBe(false)
  })

  it('ignores a second action while one is in flight', async () => {
    const store = await startedStore()

    vi.mocked(api.solveAd).mockResolvedValue(solved)

    const first = store.solve('a1')

    await store.solve('a1')
    await store.buy('hpot')
    await first

    expect(api.solveAd).toHaveBeenCalledTimes(1)
    expect(api.buyItem).not.toHaveBeenCalled()
  })

  it('keeps the applied result when refetching ads fails', async () => {
    const store = await startedStore()

    vi.mocked(api.solveAd).mockResolvedValue(solved)
    vi.mocked(api.getAds).mockRejectedValue(
      new ApiError('UPSTREAM_ERROR', 'The game server failed'),
    )

    await store.solve('a1')

    expect(store.game?.score).toBe(20)
    expect(store.error).toBe('The game server failed')
    expect(store.status).toBe('playing')
  })

  it('keeps the stats and refetches ads when the action fails', async () => {
    const store = await startedStore()

    vi.mocked(api.solveAd).mockRejectedValue(
      new ApiError('ACTION_UNAVAILABLE', 'That ad or item is no longer available'),
    )

    await store.solve('a1')

    expect(store.game).toEqual(game)
    expect(store.ads).toEqual([ad('a2')])
    expect(store.error).toBe('That ad or item is no longer available')
    expect(store.status).toBe('playing')
  })

  it('ends the game when the follow-up ad fetch returns game over', async () => {
    const store = await startedStore()

    vi.mocked(api.solveAd).mockResolvedValue({ ...solved, success: false, lives: 0 })
    vi.mocked(api.getAds).mockRejectedValue(gameOver)

    await store.solve('a1')

    expect(store.status).toBe('gameOver')
    expect(store.error).toBeNull()
    expect(store.game?.lives).toBe(0)
    expect(store.activeGame).toBeNull()
    expect(loadSnapshot()).toBeNull()
  })

  it('merges a purchase into the game and refetches ads', async () => {
    const store = await startedStore()

    vi.mocked(api.buyItem).mockResolvedValue({
      shoppingSuccess: true,
      gold: 50,
      lives: 3,
      level: 1,
      turn: 1,
    })

    await store.buy('hpot')

    expect(api.buyItem).toHaveBeenCalledWith('g1', 'hpot')
    expect(store.game).toEqual({ ...game, gold: 50, level: 1, turn: 1 })
    expect(store.lastResult).toEqual({ success: true, message: 'Bought Healing potion' })
    expect(store.ads).toEqual([ad('a2')])
  })

  it('records a failed purchase with the level from the response', async () => {
    const store = await startedStore()

    vi.mocked(api.buyItem).mockResolvedValue({
      shoppingSuccess: false,
      gold: 0,
      lives: 3,
      level: 0,
      turn: 1,
    })

    await store.buy('hpot')

    expect(api.buyItem).toHaveBeenCalledWith('g1', 'hpot')
    expect(store.lastResult).toEqual({ success: false, message: 'Could not buy Healing potion' })
    expect(store.game).toEqual({ ...game, turn: 1 })
  })

  it('restores a saved game and refetches its ads', async () => {
    saveSnapshot({
      game: { ...game, score: 300 },
      shop,
      reputation: STARTING_REPUTATION,
      reputationCheckedTurn: null,
    })

    const store = useGameStore()

    await store.restore()

    expect(store.status).toBe('playing')
    expect(store.game?.score).toBe(300)
    expect(api.getShop).not.toHaveBeenCalled()
    expect(store.ads).toEqual([ad('a1')])
  })

  it('stays idle when the snapshot is not valid JSON', async () => {
    sessionStorage.setItem(STORAGE_KEY, '{')
    const store = useGameStore()

    await store.restore()

    expect(store.status).toBe('idle')
    expect(api.getAds).not.toHaveBeenCalled()
  })

  it('returns to the start screen when the restored game no longer exists', async () => {
    saveSnapshot({ game, shop, reputation: STARTING_REPUTATION, reputationCheckedTurn: null })
    vi.mocked(api.getAds).mockRejectedValue(new ApiError('GAME_NOT_FOUND', 'Game not found'))
    const store = useGameStore()

    await store.restore()

    expect(store.status).toBe('idle')
    expect(store.game).toBeNull()
    expect(store.error).toBe('Game not found')
    expect(loadSnapshot()).toBeNull()
  })

  it('stays idle when reloading without a game', async () => {
    const store = useGameStore()

    await store.reload()

    expect(store.status).toBe('idle')
    expect(api.getAds).not.toHaveBeenCalled()
  })

  it('clears the whole board when the game no longer exists', async () => {
    const store = await startedStore()

    vi.mocked(api.solveAd).mockResolvedValue(solved)
    vi.mocked(api.getAds).mockRejectedValue(new ApiError('GAME_NOT_FOUND', 'Game not found'))

    await store.solve('a1')

    expect(store.status).toBe('idle')
    expect(store.ads).toEqual([])
    expect(store.shop).toEqual([])
    expect(store.lastResult).toBeNull()
  })

  it('logs an unexpected error and shows a generic message', async () => {
    const bug = new TypeError('x is undefined')
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    vi.mocked(api.startGame).mockRejectedValue(bug)
    const store = useGameStore()

    await store.start()

    expect(store.error).toBe('Something went wrong')
    expect(consoleError).toHaveBeenCalledWith(bug)
  })

  it('keeps the current game on screen until the new one is ready', async () => {
    const store = await startedStore()
    const next = deferred<Game>()

    vi.mocked(api.startGame).mockReturnValue(next.promise)
    vi.mocked(api.getShop).mockResolvedValue(shop)

    const starting = store.start()

    expect(store.isBusy).toBe(true)
    expect(store.status).toBe('playing')
    expect(store.game).toEqual(game)

    next.resolve({ ...game, gameId: 'g2' })
    await starting

    expect(store.isBusy).toBe(false)
    expect(store.game?.gameId).toBe('g2')
    expect(store.ads).toEqual([ad('a2')])
    expect(loadSnapshot()?.game.gameId).toBe('g2')
  })

  it('keeps the game-over screen while a new game starts', async () => {
    const store = await startedStore()

    vi.mocked(api.solveAd).mockRejectedValue(gameOver)
    await store.solve('a1')

    const next = deferred<Game>()

    vi.mocked(api.startGame).mockReturnValue(next.promise)
    vi.mocked(api.getShop).mockResolvedValue(shop)

    const starting = store.start()

    expect(store.status).toBe('gameOver')

    next.resolve({ ...game, gameId: 'g2' })
    await starting

    expect(store.status).toBe('playing')
    expect(store.game?.gameId).toBe('g2')
  })

  it('keeps the current game when starting a new one fails', async () => {
    const store = await startedStore()

    vi.mocked(api.startGame).mockResolvedValue({ ...game, gameId: 'g2' })
    vi.mocked(api.getShop).mockRejectedValue(new ApiError('UPSTREAM_TIMEOUT', 'Timed out'))

    await store.start()

    expect(store.status).toBe('playing')
    expect(store.game).toEqual(game)
    expect(store.error).toBe('Timed out')
    expect(loadSnapshot()?.game.gameId).toBe('g1')
  })

  it('keeps a restored game playing when its ads fail to load', async () => {
    saveSnapshot({ game, shop, reputation: STARTING_REPUTATION, reputationCheckedTurn: null })
    vi.mocked(api.getAds).mockRejectedValue(new ApiError('UPSTREAM_TIMEOUT', 'Timed out'))
    const store = useGameStore()

    await store.restore()

    expect(store.status).toBe('playing')
    expect(store.error).toBe('Timed out')
  })

  describe('reputation', () => {
    const steal = { people: 1, state: -2, underworld: 0 }
    const checked = { people: 4.3, state: -8, underworld: 0 }

    async function storeWithStealAd() {
      const store = await startedStore()

      store.ads = [{ ...ad('a1'), reputation: steal }]

      return store
    }

    it("adds the solved ad's effect after a success", async () => {
      const store = await storeWithStealAd()

      vi.mocked(api.solveAd).mockResolvedValue(solved)
      await store.solve('a1')

      expect(store.reputation).toEqual(steal)
      expect(loadSnapshot()?.reputation).toEqual(steal)
    })

    it('does not change reputation after a failure', async () => {
      const store = await storeWithStealAd()

      vi.mocked(api.solveAd).mockResolvedValue({ ...solved, success: false })
      await store.solve('a1')

      expect(store.reputation).toEqual(STARTING_REPUTATION)
    })

    it('adds nothing when the solved ad has left the list', async () => {
      const store = await storeWithStealAd()

      vi.mocked(api.solveAd).mockResolvedValue(solved)
      await store.solve('gone')

      expect(store.error).toBeNull()
      expect(store.reputation).toEqual(STARTING_REPUTATION)
    })

    it('replaces the estimate with the checked values and spends a turn', async () => {
      vi.mocked(api.startGame).mockResolvedValue({ ...game, turn: 5 })
      const store = await storeWithStealAd()

      vi.mocked(api.checkReputation).mockResolvedValue(checked)
      await store.checkReputation()

      expect(api.checkReputation).toHaveBeenCalledWith('g1')
      expect(store.reputation).toEqual(checked)
      expect(store.reputationCheckedTurn).toBe(6)
      expect(store.activeGame?.turn).toBe(6)
      expect(api.getAds).toHaveBeenCalledTimes(1)
      expect(loadSnapshot()).toMatchObject({ reputation: checked, reputationCheckedTurn: 6 })
    })

    it('marks the check as pending while it runs', async () => {
      const store = await storeWithStealAd()
      const answer = deferred<typeof checked>()

      vi.mocked(api.checkReputation).mockReturnValue(answer.promise)
      const checking = store.checkReputation()

      expect(store.isPending('reputation', 'reputation')).toBe(true)

      answer.resolve(checked)
      await checking

      expect(store.isPending('reputation', 'reputation')).toBe(false)
    })

    it('keeps the estimate when the check fails', async () => {
      const store = await storeWithStealAd()

      vi.mocked(api.checkReputation).mockRejectedValue(
        new ApiError('UPSTREAM_TIMEOUT', 'The game did not answer'),
      )

      await store.checkReputation()

      expect(store.reputation).toEqual(STARTING_REPUTATION)
      expect(store.reputationCheckedTurn).toBeNull()
      expect(store.error).toBe('The game did not answer')
      expect(api.getAds).toHaveBeenCalledTimes(1)
    })

    it('resets on a new game', async () => {
      const store = await storeWithStealAd()

      vi.mocked(api.solveAd).mockResolvedValue(solved)
      await store.solve('a1')
      vi.mocked(api.startGame).mockResolvedValue({ ...game, gameId: 'g2' })
      vi.mocked(api.getShop).mockResolvedValue(shop)
      await store.start()

      expect(store.reputation).toEqual(STARTING_REPUTATION)
      expect(store.reputationCheckedTurn).toBeNull()
    })

    it('restores the reputation of a saved game', async () => {
      saveSnapshot({ game, shop, reputation: checked, reputationCheckedTurn: 3 })
      const store = useGameStore()

      await store.restore()

      expect(store.reputation).toEqual(checked)
      expect(store.reputationCheckedTurn).toBe(3)
    })
  })

  describe('dragon stats', () => {
    const bought = { shoppingSuccess: true, gold: 0, lives: 3, level: 2, turn: 1 }

    it('adds a successful purchase to its stat and saves it', async () => {
      const store = await startedStore()

      vi.mocked(api.buyItem).mockResolvedValue(bought)
      await store.buy('ch')

      expect(store.stats).toEqual({ ...STARTING_STATS, claws: 2 })
      expect(loadSnapshot()?.stats).toEqual({ ...STARTING_STATS, claws: 2 })
    })

    it('leaves the stats alone when the purchase fails', async () => {
      const store = await startedStore()

      vi.mocked(api.buyItem).mockResolvedValue({ ...bought, shoppingSuccess: false, level: 0 })
      await store.buy('ch')

      expect(store.stats).toEqual(STARTING_STATS)
    })

    it('starts a new game with the starting stats', async () => {
      const store = await startedStore()

      vi.mocked(api.buyItem).mockResolvedValue(bought)
      await store.buy('mtrix')
      await store.start()

      expect(store.stats).toEqual(STARTING_STATS)
    })

    it('restores the stats of a saved game', async () => {
      const stats = { ...STARTING_STATS, wings: 3 }

      saveSnapshot({
        game,
        shop,
        reputation: STARTING_REPUTATION,
        reputationCheckedTurn: null,
        stats,
      })

      const store = useGameStore()

      await store.restore()

      expect(store.stats).toEqual(stats)
    })

    it('restores a snapshot saved without stats with the starting stats', async () => {
      saveSnapshot({ game, shop, reputation: STARTING_REPUTATION, reputationCheckedTurn: null })
      const store = useGameStore()

      await store.restore()

      expect(store.status).toBe('playing')
      expect(store.stats).toEqual(STARTING_STATS)
    })
  })
})
