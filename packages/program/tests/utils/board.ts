import { IdlTypes } from "@coral-xyz/anchor";
import { PieceType } from "./constants";
import { Chess } from "../../target/types/chess";

/**
 * Convert algebraic notation (e.g., "e4") to board index (0-63)
 * @param algebraic Algebraic notation (e.g., "e4")
 * @returns Board index (0-63)
 */
export function algebraicToIndex(algebraic: string): number {
  // const file = algebraic.charCodeAt(0) - 97; // 'a' is 97 in ASCII
  // const rank = parseInt(algebraic.charAt(1)) - 1;

  // return rank * 8 + file;
  if (algebraic.length !== 2) {
    throw new Error(`Invalid square notation: ${algebraic}`);
  }

  const file = algebraic.charCodeAt(0) - "a".charCodeAt(0);
  const rank = parseInt(algebraic[1]) - 1;

  if (file < 0 || file > 7 || rank < 0 || rank > 7) {
    throw new Error(`Invalid square notation: ${algebraic}`);
  }

  return rank * 8 + file;
}

/**
 * Convert board index (0-63) to algebraic notation (e.g., "e4")
 * @param index Board index (0-63)
 * @returns Algebraic notation (e.g., "e4")
 */
export function indexToAlgebraic(index: number): string {
  const file = String.fromCharCode(97 + (index % 8));
  const rank = Math.floor(index / 8) + 1;

  return `${file}${rank}`;
}

/**
 * Create a move object for testing
 * @param from Starting square (0-63)
 * @param to Destination square (0-63)
 * @param promotionPiece Optional promotion piece type
 * @returns Move object in the format expected by the program
 */
export function createMove(
  from: number,
  to: number,
  promotionPiece: PieceType | null = null
): {
  fromSquare: number;
  toSquare: number;
  promotionPiece: IdlTypes<Chess>["pieceType"] | null;
} {
  const pPiece = promotionPiece
    ? ({
        [promotionPiece]: {},
      } as IdlTypes<Chess>["pieceType"])
    : null;

  return {
    fromSquare: from,
    toSquare: to,
    promotionPiece: pPiece,
  };
}

/**
 * Create a move object from algebraic notation
 * @param fromAlgebraic Starting square in algebraic notation (e.g., "e2")
 * @param toAlgebraic Destination square in algebraic notation (e.g., "e4")
 * @param promotionPiece Optional promotion piece type
 * @returns Move object in the format expected by the program
 */
export function createMoveFromAlgebraic(
  fromAlgebraic: string,
  toAlgebraic: string,
  promotionPiece: PieceType | null = null
): {
  fromSquare: number;
  toSquare: number;
  promotionPiece: IdlTypes<Chess>["pieceType"] | null;
} {
  return createMove(
    algebraicToIndex(fromAlgebraic),
    algebraicToIndex(toAlgebraic),
    promotionPiece
  );
}

/**
 * Set up a custom board position for testing
 * @param pieces Array of pieces and their positions
 * @returns 64-element array representing the board
 */
export function setupCustomBoard(
  pieces: Array<{
    piece: number; // Piece encoding
    position: number | string; // Board index or algebraic notation
  }>
): number[] {
  // Start with an empty board
  const board = Array(64).fill(0);

  // Place pieces
  for (const { piece, position } of pieces) {
    const index =
      typeof position === "string" ? algebraicToIndex(position) : position;

    board[index] = piece;
  }

  return board;
}

/**
 * Get a FEN string from a board array
 * @param board 64-element array representing the board
 * @returns FEN string representation
 */
export function boardToFEN(board: number[]): string {
  let fen = "";
  let emptyCount = 0;

  for (let rank = 7; rank >= 0; rank--) {
    for (let file = 0; file < 8; file++) {
      const index = rank * 8 + file;
      const piece = board[index];

      if (piece === 0) {
        emptyCount++;
      } else {
        if (emptyCount > 0) {
          fen += emptyCount.toString();
          emptyCount = 0;
        }

        let pieceChar = "";
        switch (piece & 0x0f) {
          case 1:
            pieceChar = "p";
            break; // Pawn
          case 2:
            pieceChar = "n";
            break; // Knight
          case 3:
            pieceChar = "b";
            break; // Bishop
          case 4:
            pieceChar = "r";
            break; // Rook
          case 5:
            pieceChar = "q";
            break; // Queen
          case 6:
            pieceChar = "k";
            break; // King
        }

        // If it's a white piece, make it uppercase
        if ((piece & 0x10) !== 0) {
          pieceChar = pieceChar.toUpperCase();
        }

        fen += pieceChar;
      }
    }

    if (emptyCount > 0) {
      fen += emptyCount.toString();
      emptyCount = 0;
    }

    if (rank > 0) {
      fen += "/";
    }
  }

  return fen;
}

/**
 * Create a FEN string from a board position in algebraic notation
 * @param piecePositions Object mapping algebraic positions to pieces
 * @returns FEN string representation
 */
export function createFENFromAlgebraic(
  piecePositions: Record<string, number>
): string {
  const board = Array(64).fill(0);

  for (const [algebraic, piece] of Object.entries(piecePositions)) {
    const index = algebraicToIndex(algebraic);
    board[index] = piece;
  }

  return boardToFEN(board);
}

/**
 * Setup common test positions
 */
export const TEST_POSITIONS = {
  // Position where white can castle kingside
  WHITE_KINGSIDE_CASTLE: setupCustomBoard([
    { piece: 0x16, position: "e1" }, // White king
    { piece: 0x14, position: "h1" }, // White rook
    { piece: 0x26, position: "e8" }, // Black king
  ]),

  // Position where black can castle queenside
  BLACK_QUEENSIDE_CASTLE: setupCustomBoard([
    { piece: 0x16, position: "e1" }, // White king
    { piece: 0x26, position: "e8" }, // Black king
    { piece: 0x24, position: "a8" }, // Black rook
  ]),

  // Position with white pawn ready for promotion
  WHITE_PAWN_PROMOTION: setupCustomBoard([
    { piece: 0x16, position: "e1" }, // White king
    { piece: 0x11, position: "a7" }, // White pawn
    { piece: 0x26, position: "e8" }, // Black king
  ]),

  // Position for en passant capture
  EN_PASSANT_POSITION: setupCustomBoard([
    { piece: 0x16, position: "e1" }, // White king
    { piece: 0x11, position: "e5" }, // White pawn
    { piece: 0x21, position: "d5" }, // Black pawn (just moved from d7 to d5)
    { piece: 0x26, position: "e8" }, // Black king
  ]),

  // Checkmate position
  CHECKMATE_POSITION: setupCustomBoard([
    { piece: 0x16, position: "e1" }, // White king
    { piece: 0x15, position: "a7" }, // White queen
    { piece: 0x26, position: "h8" }, // Black king
  ]),

  // Stalemate position
  STALEMATE_POSITION: setupCustomBoard([
    { piece: 0x16, position: "e1" }, // White king
    { piece: 0x15, position: "g7" }, // White queen
    { piece: 0x26, position: "h8" }, // Black king - stalemate
  ]),

  // Position for checking 50-move rule
  FIFTY_MOVE_POSITION: setupCustomBoard([
    { piece: 0x16, position: "e1" }, // White king
    { piece: 0x13, position: "c1" }, // White bishop
    { piece: 0x26, position: "e8" }, // Black king
    { piece: 0x23, position: "f8" }, // Black bishop
  ]),
};
