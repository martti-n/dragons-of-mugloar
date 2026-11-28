import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify'
import { GameApiError, type GameApiErrorCode } from './game-api/errors'
import type { ErrorBody, ErrorCode } from './schemas/common'

interface MappedError {
  status: number
  code: ErrorCode
}

/** Our own fixed text per code: error messages from upstream or from the code never reach the client. */
const messages: Record<ErrorCode, string> = {
  INVALID_REQUEST: 'Invalid request',
  NOT_FOUND: 'Not found',
  GAME_NOT_FOUND: 'Game not found',
  GAME_OVER: 'Game over',
  ACTION_UNAVAILABLE: 'That ad or item is no longer available',
  UPSTREAM_TIMEOUT: 'The game server did not respond',
  UPSTREAM_ERROR: 'The game server failed',
  INTERNAL_ERROR: 'Something went wrong',
}

// Upstream 400 means our request was valid but the game changed (the ad expired or was taken), hence 409.
const upstreamErrors: Record<GameApiErrorCode, MappedError> = {
  GAME_OVER: { status: 410, code: 'GAME_OVER' },
  BAD_REQUEST: { status: 409, code: 'ACTION_UNAVAILABLE' },
  NOT_FOUND: { status: 404, code: 'GAME_NOT_FOUND' },
  TIMEOUT: { status: 504, code: 'UPSTREAM_TIMEOUT' },
  UPSTREAM_ERROR: { status: 502, code: 'UPSTREAM_ERROR' },
  INVALID_RESPONSE: { status: 502, code: 'UPSTREAM_ERROR' },
}

// `unknown`, not FastifyError: Fastify passes on whatever was thrown, even a string or null.
function mapError(error: unknown): MappedError {
  if (error instanceof GameApiError) {
    return upstreamErrors[error.code]
  }

  // Fastify's own client errors keep their status: route input validation (400), an empty JSON body (400),
  // an unsupported media type (415). Everything else, including a response that fails its schema, is ours.
  const status =
    error instanceof Error && 'statusCode' in error && typeof error.statusCode === 'number'
      ? error.statusCode
      : 500

  if (status >= 400 && status < 500) {
    return { status, code: 'INVALID_REQUEST' }
  }

  return { status: 500, code: 'INTERNAL_ERROR' }
}

const body = (code: ErrorCode): ErrorBody => ({ code, message: messages[code] })

export function errorHandler(error: FastifyError, request: FastifyRequest, reply: FastifyReply) {
  const { status, code } = mapError(error)

  if (status >= 500) {
    request.log.error({ err: error }, code)
  } else {
    request.log.info({ err: error }, code)
  }

  reply.code(status).send(body(code))
}

export function notFoundHandler(_request: FastifyRequest, reply: FastifyReply) {
  reply.code(404).send(body('NOT_FOUND'))
}
