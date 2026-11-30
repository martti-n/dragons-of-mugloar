export interface Game {
  gameId: string
  lives: number
  gold: number
  level: number
  score: number
  turn: number
}

export interface Ad {
  adId: string
  message: string
  reward: number
  expiresIn: number
  probability: string
  successRate: number
  expectedValue: number
  recommended: boolean
  trap: boolean
}

export interface ShopItem {
  id: string
  name: string
  cost: number
}

export interface SolveResult {
  success: boolean
  lives: number
  gold: number
  score: number
  turn: number
  message: string
}

export interface BuyResult {
  shoppingSuccess: boolean
  gold: number
  lives: number
  level: number
  turn: number
}

export type ErrorCode =
  | 'INVALID_REQUEST'
  | 'NOT_FOUND'
  | 'GAME_NOT_FOUND'
  | 'GAME_OVER'
  | 'ACTION_UNAVAILABLE'
  | 'UPSTREAM_TIMEOUT'
  | 'UPSTREAM_ERROR'
  | 'INTERNAL_ERROR'
  | 'NETWORK_ERROR'
