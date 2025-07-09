import { PublicKey } from "@solana/web3.js";
import { PieceType } from "./types";

export const CHESS_PROGRAM_ID = new PublicKey(
  "Bj8b5ZJDNeAmoV8r9mmUnpcjfTEr29fk7gFCuC64r68M"
);

export const CHESS_CONSTANTS = {
  BOARD_SIZE: 64,
  FILES: ["a", "b", "c", "d", "e", "f", "g", "h"],
  RANKS: [1, 2, 3, 4, 5, 6, 7, 8],
  // STARTING_FEN: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  DEFAULT_RATING: 1200,
  MAX_MOVES: 500,
  SEEDS: {
    PLATFORM_CONFIG: "platform_config",
    GAME_AUTHORITY: "platform_config",
    INTEGRATOR_CONFOG: "integrator",
    GAME: "chess_game",
    TOKEN_VAULT: "token_vault",
    // GAME_ESCROW: "game_escrow",
    // PLAYER_PROFILE: "player_profile",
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
