import { enableAutoUnmount, flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from '../src/api/client'
import type { Ad, Game } from '../src/api/types'
import { saveSnapshot } from '../src/stores/snapshot'
import App from '../src/App.vue'

vi.mock('../src/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/api/client')>()),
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
  trap: false,
}

function stubScreen(large: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: large, media: query }))
}

enableAutoUnmount(afterEach)

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }

  HTMLDialogElement.prototype.close = function () {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
})

async function mountApp() {
  const wrapper = mount(App, { attachTo: document.body })

  await flushPromises()

  return wrapper
}

const clickButton = async (wrapper: VueWrapper, text: string) => {
  const button = wrapper.findAll('button').find((b) => b.text() === text)

  if (!button) {
    throw new Error(`No button "${text}"`)
  }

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

  it.each([
    [1, true],
    [2, false],
  ])('highlights the lives stat only on the last life (%i lives)', async (lives, highlighted) => {
    vi.mocked(api.startGame).mockResolvedValue({ ...game, lives })
    const wrapper = await mountApp()

    await clickButton(wrapper, 'Start game')

    expect(wrapper.find('[aria-label="Game stats"] dd.text-danger').exists()).toBe(highlighted)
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

  it('enables buying an item only once the gold covers it', async () => {
    vi.mocked(api.solveAd).mockResolvedValue({
      success: true,
      lives: 3,
      gold: 50,
      score: 50,
      turn: 1,
      message: 'Done',
    })

    const wrapper = await mountApp()
    const buyButton = () => wrapper.get('[aria-label="Buy Healing potion"]')

    await clickButton(wrapper, 'Start game')

    expect(buyButton().attributes('disabled')).toBeDefined()

    await clickButton(wrapper, 'Solve')

    expect(buyButton().attributes('disabled')).toBeUndefined()
  })

  it('opens the shop by default on large screens', async () => {
    stubScreen(true)
    const wrapper = await mountApp()

    await clickButton(wrapper, 'Start game')

    expect(wrapper.get('[aria-label="Shop"]').attributes('aria-expanded')).toBe('true')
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

    vi.mocked(api.getAds).mockResolvedValue([{ ...ad, adId: 'a2', message: 'Find the cat' }])
    await clickButton(wrapper, 'Reload')

    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Find the cat')
  })

  it('resumes a saved game after a page reload', async () => {
    saveSnapshot({ game: { ...game, score: 300 }, shop: [] })

    const wrapper = await mountApp()

    expect(wrapper.text()).toContain('Help the baker')
    expect(wrapper.get('[aria-label="Game stats"]').text()).toContain('300')
    expect(api.startGame).not.toHaveBeenCalled()
  })

  it('shows a loading message while a saved game fetches its ads', async () => {
    saveSnapshot({ game, shop: [] })
    vi.mocked(api.getAds).mockReturnValue(new Promise(() => {}))

    const wrapper = await mountApp()

    expect(wrapper.text()).toContain('Loading missions…')
    expect(wrapper.text()).not.toContain('No missions right now')
  })

  it('says so when there are no ads', async () => {
    vi.mocked(api.getAds).mockResolvedValue([])

    const wrapper = await mountApp()

    await clickButton(wrapper, 'Start game')

    expect(wrapper.text()).toContain('No missions right now')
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
