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
  expectedReward: number
  recommended: boolean
  trap: boolean
  reputation: Reputation | null
}

export interface Reputation {
  people: number
  state: number
  underworld: number
}

export interface ItemEffect {
  type: 'lives' | 'levels'
  amount: number
}

export interface ShopItem {
  id: string
  name: string
  cost: number
  effect: ItemEffect | null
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
