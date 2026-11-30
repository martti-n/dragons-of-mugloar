import { z } from 'zod'
import { decodeAd } from './decode'
import { errorFromFailure, errorFromStatus } from './errors'
import {
  buyResultSchema,
  gameSchema,
  rawAdSchema,
  shopItemSchema,
  solveResultSchema,
} from '../schemas/game-api'

export interface GameApiOptions {
  baseUrl: string
  timeoutMs: number
  fetch?: typeof fetch
}

/** The client's public methods, so tests can pass a fake. */
export type GameApi = Pick<
  GameApiClient,
  'startGame' | 'getShop' | 'getAds' | 'solveAd' | 'buyItem'
>

type Method = 'GET' | 'POST'

const id = encodeURIComponent

export class GameApiClient {
  private readonly baseUrl: string
  private readonly timeoutMs: number
  private readonly fetch: typeof fetch

  constructor({ baseUrl, timeoutMs, fetch: fetchFn = fetch }: GameApiOptions) {
    this.baseUrl = baseUrl
    this.timeoutMs = timeoutMs
    this.fetch = fetchFn
  }

  startGame() {
    return this.request('POST', '/game/start', gameSchema)
  }

  async getAds(gameId: string) {
    const ads = await this.request('GET', `/${id(gameId)}/messages`, z.array(rawAdSchema))

    return ads.map(decodeAd).filter((ad) => ad !== null)
  }

  solveAd(gameId: string, adId: string) {
    return this.request('POST', `/${id(gameId)}/solve/${id(adId)}`, solveResultSchema)
  }

  getShop(gameId: string) {
    return this.request('GET', `/${id(gameId)}/shop`, z.array(shopItemSchema))
  }

  buyItem(gameId: string, itemId: string) {
    return this.request('POST', `/${id(gameId)}/shop/buy/${id(itemId)}`, buyResultSchema)
  }

  private async request<T>(method: Method, path: string, schema: z.ZodType<T>): Promise<T> {
    const endpoint = `${method} ${path}`
    const response = await this.send(method, path, endpoint)

    return this.readBody(response, endpoint, schema)
  }

  private async send(method: Method, path: string, endpoint: string) {
    let response: Response

    try {
      response = await this.fetch(this.baseUrl + path, {
        method,
        signal: AbortSignal.timeout(this.timeoutMs),
      })
    } catch (error) {
      throw errorFromFailure(endpoint, error)
    }

    if (!response.ok) {
      throw errorFromStatus(endpoint, response.status)
    }

    return response
  }

  // The timeout also covers reading the body, so this can fail with a timeout as well as a bad body.
  private async readBody<T>(response: Response, endpoint: string, schema: z.ZodType<T>) {
    try {
      return schema.parse(await response.json())
    } catch (error) {
      throw errorFromFailure(endpoint, error)
    }
  }
}
