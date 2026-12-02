import { enableAutoUnmount, flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from '../src/api/client'
import type { Ad, Game } from '../src/api/types'
import { saveSnapshot } from '../src/stores/snapshot'
import App from '../src/App.vue'
import { STARTING_REPUTATION } from '../src/lib/reputation'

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
  expectedReward: 31.7,
  recommended: true,
  trap: false,
  reputation: null,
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

const stat = (wrapper: VueWrapper, label: string) =>
  wrapper
    .get('[aria-label="Game stats"]')
    .findAll('dl > div')
    .find((item) => item.get('dt').text() === label)
    ?.get('dd')
    .text()

const missions = (wrapper: VueWrapper) => wrapper.findAll('article h3').map((h3) => h3.text())

const game: Game = { gameId: 'g1', lives: 3, gold: 0, level: 0, score: 0, turn: 0 }

describe('App', () => {
  beforeEach(() => {
    stubScreen(false)
    setActivePinia(createPinia())
    sessionStorage.clear()
    vi.resetAllMocks()
    vi.mocked(api.startGame).mockResolvedValue(game)

    vi.mocked(api.getShop).mockResolvedValue([
      { id: 'hpot', name: 'Healing potion', cost: 50, effect: { type: 'lives', amount: 1 } },
    ])

    vi.mocked(api.getAds).mockResolvedValue([ad])
  })

  describe('starting and resuming', () => {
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

    it('resumes a saved game after a page reload', async () => {
      saveSnapshot({
        game: { ...game, score: 300 },
        shop: [],
        reputation: STARTING_REPUTATION,
        reputationCheckedTurn: null,
      })

      const wrapper = await mountApp()

      expect(wrapper.text()).toContain('Help the baker')
      expect(wrapper.get('[aria-label="Game stats"]').text()).toContain('300')
      expect(api.startGame).not.toHaveBeenCalled()
    })

    it('shows a loading message while a saved game fetches its ads', async () => {
      saveSnapshot({ game, shop: [], reputation: STARTING_REPUTATION, reputationCheckedTurn: null })
      vi.mocked(api.getAds).mockReturnValue(new Promise(() => {}))

      const wrapper = await mountApp()

      expect(wrapper.text()).toContain('Loading missions…')
      expect(wrapper.text()).not.toContain('No missions right now')
    })
  })

  describe('stats', () => {
    it('shows each stat under its own label', async () => {
      vi.mocked(api.startGame).mockResolvedValue({
        ...game,
        lives: 3,
        gold: 120,
        level: 2,
        score: 450,
        turn: 7,
      })

      const wrapper = await mountApp()

      await clickButton(wrapper, 'Start game')

      expect(stat(wrapper, 'Score')).toBe('450')
      expect(stat(wrapper, 'Gold')).toBe('120')
      expect(stat(wrapper, 'Lives')).toBe('3')
      expect(stat(wrapper, 'Level')).toBe('2')
      expect(stat(wrapper, 'Turn')).toBe('7')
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
  })

  describe('missions', () => {
    it('solves the chosen ad and shows the result', async () => {
      vi.mocked(api.getAds).mockResolvedValue([
        ad,
        { ...ad, adId: 'a2', message: 'Find the cat', recommended: false },
      ])

      vi.mocked(api.solveAd).mockResolvedValue({
        success: true,
        lives: 3,
        gold: 42,
        score: 45,
        turn: 1,
        message: 'You found the cat',
      })

      const wrapper = await mountApp()

      await clickButton(wrapper, 'Start game')

      const card = wrapper.findAll('article').find((item) => item.text().includes('Find the cat'))

      await card?.get('button').trigger('click')
      await flushPromises()

      expect(api.solveAd).toHaveBeenCalledExactlyOnceWith('g1', 'a2')
      expect(stat(wrapper, 'Gold')).toBe('42')
      expect(stat(wrapper, 'Score')).toBe('45')
      expect(wrapper.get('[role="status"]').text()).toBe('You found the cat')
    })

    it('reorders the missions when the player picks another sort', async () => {
      const other = { ...ad, recommended: false }

      vi.mocked(api.getAds).mockResolvedValue([
        {
          ...other,
          adId: 'a1',
          message: 'Rich',
          reward: 90,
          successRate: 0.4,
          expectedReward: 36,
          expiresIn: 5,
        },
        {
          ...other,
          adId: 'a2',
          message: 'Safe',
          reward: 10,
          successRate: 0.9,
          expectedReward: 9,
          expiresIn: 4,
        },
        {
          ...other,
          adId: 'a3',
          message: 'Urgent',
          reward: 50,
          successRate: 0.6,
          expectedReward: 30,
          expiresIn: 1,
        },
      ])

      const wrapper = await mountApp()

      await clickButton(wrapper, 'Start game')

      expect(missions(wrapper)).toEqual(['Rich', 'Urgent', 'Safe'])

      await wrapper.get('select').setValue('successRate')

      expect(missions(wrapper)).toEqual(['Safe', 'Urgent', 'Rich'])

      await wrapper.get('select').setValue('expiresIn')

      expect(missions(wrapper)).toEqual(['Urgent', 'Safe', 'Rich'])
    })

    it('says so when there are no ads', async () => {
      vi.mocked(api.getAds).mockResolvedValue([])

      const wrapper = await mountApp()

      await clickButton(wrapper, 'Start game')

      expect(wrapper.text()).toContain('No missions right now')
    })
  })

  describe('shop', () => {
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

    it('buys the chosen item and shows the result', async () => {
      vi.mocked(api.startGame).mockResolvedValue({ ...game, gold: 120 })

      vi.mocked(api.getShop).mockResolvedValue([
        { id: 'hpot', name: 'Healing potion', cost: 50, effect: { type: 'lives', amount: 1 } },
        { id: 'cs', name: 'Claw Sharpening', cost: 100, effect: { type: 'levels', amount: 1 } },
      ])

      vi.mocked(api.buyItem).mockResolvedValue({
        shoppingSuccess: true,
        gold: 20,
        lives: 3,
        level: 1,
        turn: 1,
      })

      const wrapper = await mountApp()

      await clickButton(wrapper, 'Start game')

      const buyButton = wrapper.get('[aria-label="Buy Claw Sharpening"]')

      expect(buyButton.element.closest('section')?.textContent).toContain('100 gold')

      await buyButton.trigger('click')
      await flushPromises()

      expect(api.buyItem).toHaveBeenCalledExactlyOnceWith('g1', 'cs')
      expect(stat(wrapper, 'Gold')).toBe('20')
      expect(stat(wrapper, 'Level')).toBe('1')
      expect(wrapper.get('[role="status"]').text()).toBe('Bought Claw Sharpening')
    })
  })

  describe('errors', () => {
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
  })

  describe('game over', () => {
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

    it.each([
      [999, 'Short of the 1000-point goal by 1 this time.'],
      [1000, 'you passed the 1000-point goal.'],
    ])('tells the player whether %i points reached the goal', async (score, message) => {
      vi.mocked(api.startGame).mockResolvedValue({ ...game, score })
      const wrapper = await mountApp()

      await clickButton(wrapper, 'Start game')
      vi.mocked(api.solveAd).mockRejectedValue(new ApiError('GAME_OVER', 'Game over'))
      vi.mocked(api.getAds).mockRejectedValue(new ApiError('GAME_OVER', 'Game over'))
      await clickButton(wrapper, 'Solve')

      expect(wrapper.text()).toContain(message)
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
  })

  describe('restarting', () => {
    it('keeps the board on screen while restarting', async () => {
      const wrapper = await mountApp()

      await clickButton(wrapper, 'Start game')
      vi.mocked(api.startGame).mockReturnValue(new Promise(() => {}))
      await clickButton(wrapper, 'Restart')

      expect(wrapper.text()).toContain('Help the baker')
      expect(wrapper.text()).not.toContain('Start game')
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
})
