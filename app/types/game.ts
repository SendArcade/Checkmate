export interface Player {
  id: string
  name: string
  rating: number
  avatar?: string
}

export interface TimeControl {
  initialTime: number // seconds
  increment: number // seconds per move
  moveTimeLimit?: number // optional move time limit
}

export interface GameSettings {
  entryFee: number // SOL amount
  timeControl: TimeControl
  isRated: boolean
  allowDrawOffers: boolean
  autoAcceptDraws: boolean
}

export interface ChessGame {
  id: string
  creator: Player
  opponent?: Player
  settings: GameSettings
  status: "waiting" | "in-progress" | "completed"
  createdAt: Date
  board?: string[][] // 8x8 chess board representation
  currentTurn?: "white" | "black"
  moveHistory?: string[]
  whiteTime?: number
  blackTime?: number
}

export interface GameMove {
  from: string
  to: string
  piece: string
  notation: string
}
