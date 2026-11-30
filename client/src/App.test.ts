import { enableAutoUnmount, flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from './api/client'
import type { Ad, Game } from './api/types'
import App from './App.vue'

vi.mock('./api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./api/client')>()),
  api: {
    startGame: vi.fn(),
    getAds: vi.fn(),
    getShop: vi.fn(),
    solveAd: vi.fn(),
    buyItem: vi.fn(),
  },
}))

const ad: Ad = {
  adId: 'a1',
  message: 'Help the baker',
  reward: 42,
  expiresIn: 3,
  probability: 'Piece of cake',
  successRate: 0.97,
  expectedValue: 31.7,
  recommended: true,
}

function stubScreen(large: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: large, media: query }))
}

enableAutoUnmount(afterEach)

// jsdom has no modal dialogs: open and close by the attribute, as a browser would.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }

  HTMLDialogElement.prototype.close = function () {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
})

// Attached to the document, because visibility checks need real layout state.
async function mountApp() {
  const wrapper = mount(App, { attachTo: document.body })

  await flushPromises()

  return wrapper
}

const clickButton = async (wrapper: VueWrapper, text: string) => {
  const button = wrapper.findAll('button').find((b) => b.text() === text)

  if (!button) throw new Error(`No button "${text}"`)

  await button.trigger('click')
  await flushPromises()
}

const game: Game = { gameId: 'g1', lives: 3, gold: 0, level: 0, score: 0, turn: 0 }

describe('App', () => {
  beforeEach(() => {
    stubScreen(false)
    setActivePinia(createPinia())
    sessionStorage.clear()
    vi.resetAllMocks()
    vi.mocked(api.startGame).mockResolvedValue(game)

    vi.mocked(api.getShop).mockResolvedValue([{ id: 'hpot', name: 'Healing potion', cost: 50 }])
    vi.mocked(api.getAds).mockResolvedValue([ad])
  })

  it('starts on the start screen', async () => {
    const wrapper = await mountApp()

    expect(wrapper.text()).toContain('Start game')
    expect(wrapper.text()).not.toContain('Help the baker')
  })

  it('shows the stats, ads and shop once a game starts', async () => {
    const wrapper = await mountApp()

    await clickButton(wrapper, 'Start game')

    expect(wrapper.text()).toContain('Help the baker')
    expect(wrapper.text()).toContain('Healing potion')
    expect(wrapper.get('[aria-label="Game stats"]').text()).toContain('Lives')
  })

  it('shows the final score when the game ends', async () => {
    vi.mocked(api.solveAd).mockResolvedValue({
      success: false,
      lives: 0,
      gold: 0,
      score: 1240,
      turn: 30,
      message: 'You failed',
    })

    const wrapper = await mountApp()

    await clickButton(wrapper, 'Start game')
    vi.mocked(api.getAds).mockRejectedValue(new ApiError('GAME_OVER', 'Game over'))
    await clickButton(wrapper, 'Solve')

    expect(wrapper.text()).toContain('Game over')
    expect(wrapper.text()).toContain('1240')
    expect(wrapper.text()).toContain('Play again')
  })

  it('keeps the shop closed on small screens until the shop button opens it', async () => {
    const wrapper = await mountApp()

    await clickButton(wrapper, 'Start game')

    const toggle = wrapper.get('[aria-label="Shop"]')
    const drawer = wrapper.get(`#${toggle.attributes('aria-controls')}`)

    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(drawer.isVisible()).toBe(false)

    await toggle.trigger('click')

    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(drawer.isVisible()).toBe(true)
  })

  it('opens the shop by default on large screens', async () => {
    stubScreen(true)
    const wrapper = await mountApp()

    await clickButton(wrapper, 'Start game')

    expect(wrapper.get('[aria-label="Shop"]').attributes('aria-expanded')).toBe('true')
  })

  it('drops the room for the open shop when the game ends', async () => {
    stubScreen(true)
    vi.mocked(api.solveAd).mockRejectedValue(new ApiError('GAME_OVER', 'Game over'))
    const wrapper = await mountApp()
    const makesRoomForShop = () => wrapper.find(String.raw`.lg\:pr-80`).exists()

    await clickButton(wrapper, 'Start game')

    expect(makesRoomForShop()).toBe(true)

    await clickButton(wrapper, 'Solve')

    expect(wrapper.text()).toContain('Final score')
    expect(makesRoomForShop()).toBe(false)
  })

  it('shows a server error that offers to reload', async () => {
    const wrapper = await mountApp()

    await clickButton(wrapper, 'Start game')
    vi.mocked(api.solveAd).mockRejectedValue(
      new ApiError('UPSTREAM_TIMEOUT', 'The game server did not respond'),
    )

    await clickButton(wrapper, 'Solve')

    const alert = wrapper.get('[role="alert"]')

    expect(alert.text()).toContain('The game server did not respond')
    expect(alert.findAll('button').map((button) => button.text())).toContain('Reload')
  })

  it('keeps the board on screen while restarting', async () => {
    const wrapper = await mountApp()

    await clickButton(wrapper, 'Start game')
    vi.mocked(api.startGame).mockReturnValue(new Promise(() => {}))
    await clickButton(wrapper, 'Restart')

    expect(wrapper.text()).toContain('Help the baker')
    expect(wrapper.text()).not.toContain('Start game')
  })

  it('keeps the game-over screen while the next game starts', async () => {
    const wrapper = await mountApp()

    await clickButton(wrapper, 'Start game')
    vi.mocked(api.solveAd).mockRejectedValue(new ApiError('GAME_OVER', 'Game over'))
    await clickButton(wrapper, 'Solve')

    let startNext!: (game: Game) => void

    vi.mocked(api.startGame).mockReturnValue(new Promise((settle) => (startNext = settle)))
    await clickButton(wrapper, 'Play again')

    expect(wrapper.text()).toContain('Final score')
    expect(wrapper.text()).toContain('Starting…')

    startNext({ ...game, gameId: 'g2' })
    await flushPromises()

    expect(wrapper.text()).toContain('Help the baker')
  })

  it('restarts straight away before the first turn', async () => {
    const wrapper = await mountApp()

    await clickButton(wrapper, 'Start game')
    await clickButton(wrapper, 'Restart')

    expect(api.startGame).toHaveBeenCalledTimes(2)
    expect(wrapper.get('dialog').attributes('open')).toBeUndefined()
  })

  it('asks before restarting a game in progress', async () => {
    vi.mocked(api.solveAd).mockResolvedValue({
      success: true,
      lives: 3,
      gold: 42,
      score: 42,
      turn: 1,
      message: 'Done',
    })

    const wrapper = await mountApp()

    await clickButton(wrapper, 'Start game')
    await clickButton(wrapper, 'Solve')
    await clickButton(wrapper, 'Restart')

    expect(wrapper.get('dialog').attributes('open')).toBeDefined()
    expect(api.startGame).toHaveBeenCalledTimes(1)

    await clickButton(wrapper, 'Keep playing')

    expect(wrapper.get('dialog').attributes('open')).toBeUndefined()
    expect(api.startGame).toHaveBeenCalledTimes(1)

    await clickButton(wrapper, 'Restart')
    await clickButton(wrapper, 'Start new game')

    expect(wrapper.get('dialog').attributes('open')).toBeUndefined()
    expect(api.startGame).toHaveBeenCalledTimes(2)
  })
})
