import { ZodError } from 'zod'

export type GameApiErrorCode =
  'GAME_OVER' | 'NOT_FOUND' | 'BAD_REQUEST' | 'TIMEOUT' | 'UPSTREAM_ERROR' | 'INVALID_RESPONSE'

export class GameApiError extends Error {
  readonly code: GameApiErrorCode

  constructor(code: GameApiErrorCode, message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'GameApiError'
    this.code = code
  }
}

const codeByStatus: Record<number, GameApiErrorCode> = {
  400: 'BAD_REQUEST',
  404: 'NOT_FOUND',
  410: 'GAME_OVER',
}

export function errorFromStatus(endpoint: string, status: number) {
  const code = codeByStatus[status] ?? 'UPSTREAM_ERROR'

  return new GameApiError(code, `${endpoint} returned ${status}`)
}

/** Keeps the original error as `cause`, so logs show the real reason (for example ECONNREFUSED). */
export function errorFromFailure(endpoint: string, error: unknown) {
  if (error instanceof DOMException && error.name === 'TimeoutError') {
    return new GameApiError('TIMEOUT', `${endpoint} timed out`, { cause: error })
  }

  if (error instanceof SyntaxError || error instanceof ZodError) {
    return new GameApiError('INVALID_RESPONSE', `${endpoint} returned an unexpected body`, {
      cause: error,
    })
  }

  return new GameApiError('UPSTREAM_ERROR', `${endpoint} failed`, { cause: error })
}
