import { PublicKey } from "@solana/web3.js";
import BN from "bn.js";

// Program ID - Replace with your actual program ID
export const PROGRAM_ID = new PublicKey(
  "FLZ9jU8NUe9hwdKTKoU7A6HmDqPvFP2dKL1jJgUDw1Sm"
);

// PDA Seeds
export const SEEDS = {
  PLATFORM_CONFIG: Buffer.from("platform_config"),
  GAME: Buffer.from("chess_game"),
  PLAYER_PROFILE: Buffer.from("player_profile"),
  MOVE_HISTORY: Buffer.from("move_history"),
  INTEGRATOR: Buffer.from("integrator"),
  TOKEN_VAULT: Buffer.from("token_vault"),
  GAME_AUTHORITY: Buffer.from("game_authority"),
};

// Chess piece encodings
export const PIECE = {
  EMPTY: 0,
  WHITE_PAWN: 0x11,
  WHITE_KNIGHT: 0x12,
  WHITE_BISHOP: 0x13,
  WHITE_ROOK: 0x14,
  WHITE_QUEEN: 0x15,
  WHITE_KING: 0x16,
  BLACK_PAWN: 0x21,
  BLACK_KNIGHT: 0x22,
  BLACK_BISHOP: 0x23,
  BLACK_ROOK: 0x24,
  BLACK_QUEEN: 0x25,
  BLACK_KING: 0x26,
};

// Player colors
export enum PlayerColor {
  White = "white",
  Black = "black",
}

// Game status enum
export enum GameStatus {
  WaitingForPlayer = "waitingForPlayer",
  InProgress = "inProgress",
  Finished = "finished",
  Cancelled = "cancelled",
  Disputed = "disputed",
  TimedOut = "timedOut",
}

// Game result enum
export enum GameResult {
  None = "none",
  Checkmate = "checkmate",
  Stalemate = "stalemate",
  Resignation = "resignation",
  TimeOut = "timeOut",
  FiftyMoveRule = "fiftyMoveRule",
  InsufficientMaterial = "insufficientMaterial",
  ThreefoldRepetition = "threefoldRepetition",
  DrawByAgreement = "drawByAgreement",
  Abandoned = "abandoned",
}

// Piece type enum
export enum PieceType {
  Empty = "empty",
  Pawn = "pawn",
  Rook = "rook",
  Knight = "knight",
  Bishop = "bishop",
  Queen = "queen",
  King = "king",
}

// Special move enum
export enum SpecialMove {
  None = "none",
  Castling = "castling",
  EnPassant = "enPassant",
  Promotion = "promotion",
}

// Default time controls
export const DEFAULT_TIME_CONTROLS = {
  BULLET: { initialTime: 60, increment: 0 },
  BLITZ: { initialTime: 180, increment: 2 },
  RAPID: { initialTime: 600, increment: 5 },
  CLASSICAL: { initialTime: 1800, increment: 10 },
};

// Default fees
export const DEFAULT_FEES = {
  PLATFORM_FEE_BASIS_POINTS: 500, // 5%
  INTEGRATOR_FEE_BASIS_POINTS: 1000, // 10%
};

// Test constants
export const TEST = {
  DEFAULT_ENTRY_FEE: new BN(1_000_000), // 0.001 SOL
  DEFAULT_MINT_DECIMALS: 9,
  MAX_ENTRY_FEE: new BN(10_000_000_000), // 10 SOL
};

// Initial chess board layout (standard setup)
export const INITIAL_BOARD = [
  PIECE.WHITE_ROOK,
  PIECE.WHITE_KNIGHT,
  PIECE.WHITE_BISHOP,
  PIECE.WHITE_QUEEN,
  PIECE.WHITE_KING,
  PIECE.WHITE_BISHOP,
  PIECE.WHITE_KNIGHT,
  PIECE.WHITE_ROOK,
  PIECE.WHITE_PAWN,
  PIECE.WHITE_PAWN,
  PIECE.WHITE_PAWN,
  PIECE.WHITE_PAWN,
  PIECE.WHITE_PAWN,
  PIECE.WHITE_PAWN,
  PIECE.WHITE_PAWN,
  PIECE.WHITE_PAWN,
  ...Array(32).fill(PIECE.EMPTY),
  PIECE.BLACK_PAWN,
  PIECE.BLACK_PAWN,
  PIECE.BLACK_PAWN,
  PIECE.BLACK_PAWN,
  PIECE.BLACK_PAWN,
  PIECE.BLACK_PAWN,
  PIECE.BLACK_PAWN,
  PIECE.BLACK_PAWN,
  PIECE.BLACK_ROOK,
  PIECE.BLACK_KNIGHT,
  PIECE.BLACK_BISHOP,
  PIECE.BLACK_QUEEN,
  PIECE.BLACK_KING,
  PIECE.BLACK_BISHOP,
  PIECE.BLACK_KNIGHT,
  PIECE.BLACK_ROOK,
];
