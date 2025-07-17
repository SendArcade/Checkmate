import { PublicKey } from "@solana/web3.js";
import { PieceType } from "./types";

export const CHESS_PROGRAM_ID = new PublicKey(
  "FLZ9jU8NUe9hwdKTKoU7A6HmDqPvFP2dKL1jJgUDw1Sm"
);

export const CHESS_CONSTANTS = {
  BOARD_SIZE: 64,
  FILES: ["a", "b", "c", "d", "e", "f", "g", "h"],
  RANKS: [1, 2, 3, 4, 5, 6, 7, 8],
  DEFAULT_RATING: 1200,
  MAX_MOVES: 500,
  SEEDS: {
    PLATFORM_CONFIG: "platform_config",
    GAME_AUTHORITY: "game_authority",
    INTEGRATOR_CONFIG: "integrator",
    GAME: "chess_game",
    TOKEN_VAULT: "token_vault",
    MOVE_HISTORY: "move_history",
  },
} as const;

export const PIECE_SYMBOLS = {
  [PieceType.Pawn]: { white: "♙", black: "♟" },
  [PieceType.Rook]: { white: "♖", black: "♜" },
  [PieceType.Knight]: { white: "♘", black: "♞" },
  [PieceType.Bishop]: { white: "♗", black: "♝" },
  [PieceType.Queen]: { white: "♕", black: "♛" },
  [PieceType.King]: { white: "♔", black: "♚" },
  [PieceType.Empty]: { white: "·", black: "·" },
} as const;
