import type { Ad, BuyResult, ErrorCode, Game, ShopItem, SolveResult } from './types'

export class ApiError extends Error {
  override name = 'ApiError'

  constructor(
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message)
  }
}

const networkError = () => new ApiError('NETWORK_ERROR', 'Could not reach the server')

function isErrorBody(body: unknown): body is { code: ErrorCode; message: string } {
  return (
    typeof body === 'object' &&
    body !== null &&
    'code' in body &&
    'message' in body &&
    typeof body.code === 'string' &&
    typeof body.message === 'string'
  )
}

// Responses are not validated here: the server already validates them against its route schemas.
// POSTs send no body and no Content-Type, because Fastify rejects an empty JSON body.
async function request<T>(method: 'GET' | 'POST', path: string): Promise<T> {
  let response: Response
  let body: unknown

  try {
    response = await fetch(`/api${path}`, { method })
    body = await response.json()
  } catch {
    throw networkError()
  }

  if (!response.ok) {
    throw isErrorBody(body) ? new ApiError(body.code, body.message) : networkError()
  }

  return body as T
}

export const api = {
  startGame: () => request<Game>('POST', '/games'),
  getAds: (gameId: string) => request<Ad[]>('GET', `/games/${encodeURIComponent(gameId)}/ads`),
  getShop: (gameId: string) =>
    request<ShopItem[]>('GET', `/games/${encodeURIComponent(gameId)}/shop`),
  solveAd: (gameId: string, adId: string) =>
    request<SolveResult>(
      'POST',
      `/games/${encodeURIComponent(gameId)}/ads/${encodeURIComponent(adId)}/solve`,
    ),
  buyItem: (gameId: string, itemId: string) =>
    request<BuyResult>(
      'POST',
      `/games/${encodeURIComponent(gameId)}/shop/${encodeURIComponent(itemId)}/buy`,
    ),
}
