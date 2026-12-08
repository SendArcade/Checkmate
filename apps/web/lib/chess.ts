import { Chess } from "chess.js";

/**
 * On-chain board encoding (packages/program .../state/game.rs):
 *   board_state[i], i = (rank - 1) * 8 + file, so index 0 = a1, 63 = h8.
 *   low nibble  = piece type (0 empty, 1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king)
 *   bit 0x10    = white, otherwise black
 */
export function indexToAlgebraic(index: number): string {
  const file = String.fromCharCode(97 + (index % 8));
  const rank = Math.floor(index / 8) + 1;
  return `${file}${rank}`;
}

export function algebraicToIndex(square: string): number {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  return rank * 8 + file;
}

const PIECE_LETTERS = ["", "p", "n", "b", "r", "q", "k"];

export function pieceByteToChessJs(pieceByte: number): string | null {
  const type = pieceByte & 0x0f;
  if (type === 0) return null;
  const letter = PIECE_LETTERS[type]!;
  return pieceByte & 0x10 ? letter.toUpperCase() : letter;
}

/** Convert an on-chain board_state array to a chess.js FEN piece placement. */
export function boardToFen(boardState: ArrayLike<number>): string {
  const rows: string[] = [];
  for (let rank = 7; rank >= 0; rank--) {
    let row = "";
    let empty = 0;
    for (let file = 0; file < 8; file++) {
      const piece = pieceByteToChessJs(boardState[rank * 8 + file]!);
      if (piece === null) {
        empty++;
      } else {
        if (empty > 0) {
          row += String(empty);
          empty = 0;
        }
        row += piece;
      }
    }
    if (empty > 0) row += String(empty);
    rows.push(row);
  }
  return rows.join("/");
}

export interface OnchainMove {
  fromSquare: number;
  toSquare: number;
  promotionPiece?: number | null; // u8 piece type, 255/undefined = none
  capturedPiece?: number | null;
  specialMove?: number;
  timestamp?: bigint | number;
}

const PROMOTION_TO_PIECE: Record<number, "q" | "r" | "b" | "n"> = {
  5: "q",
  4: "r",
  3: "b",
  2: "n",
};

/** Replay on-chain moves on a fresh chess.js instance. Returns null if a move is illegal in chess.js. */
export function replayMoves(moves: OnchainMove[]): Chess | null {
  const chess = new Chess();
  for (const move of moves) {
    const from = indexToAlgebraic(move.fromSquare);
    const to = indexToAlgebraic(move.toSquare);
    const promotion =
      move.promotionPiece !== undefined &&
      move.promotionPiece !== null &&
      move.promotionPiece !== 255
        ? PROMOTION_TO_PIECE[move.promotionPiece]
        : undefined;
    try {
      const result = chess.move({ from, to, promotion });
      if (!result) return null;
    } catch {
      return null;
    }
  }
  return chess;
}

/** SAN move list with move numbers, replayed from on-chain move history. */
export function sanMoveList(moves: OnchainMove[]): { moveNumber: number; white?: string; black?: string }[] {
  const chess = new Chess();
  const rows: { moveNumber: number; white?: string; black?: string }[] = [];
  for (const move of moves) {
    const from = indexToAlgebraic(move.fromSquare);
    const to = indexToAlgebraic(move.toSquare);
    const promotion =
      move.promotionPiece !== undefined &&
      move.promotionPiece !== null &&
      move.promotionPiece !== 255
        ? PROMOTION_TO_PIECE[move.promotionPiece]
        : undefined;
    let san: string;
    try {
      const result = chess.move({ from, to, promotion });
      if (!result) break;
      san = result.san;
    } catch {
      break;
    }
    if (chess.turn() === "w") {
      // black just moved -> close the row
      const last = rows[rows.length - 1];
      if (last && last.black === undefined) last.black = san;
      else rows.push({ moveNumber: rows.length + 1, black: san });
    } else {
      rows.push({ moveNumber: rows.length + 1, white: san });
    }
  }
  return rows;
}

const PIECE_VALUES: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Material balance (white - black) in pawns, computed from the on-chain board. */
export function materialDiff(boardState: ArrayLike<number>): number {
  let diff = 0;
  for (let i = 0; i < 64; i++) {
    const piece = pieceByteToChessJs(boardState[i]!);
    if (!piece) continue;
    const value = PIECE_VALUES[piece.toLowerCase()] ?? 0;
    diff += piece === piece.toUpperCase() ? value : -value;
  }
  return diff;
}

/** Pieces captured by each side (letters of the opponent's missing pieces). */
export function capturedPieces(boardState: ArrayLike<number>): { byWhite: string[]; byBlack: string[] } {
  const startCounts: Record<string, number> = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  const current: Record<string, { w: number; b: number }> = {
    p: { w: 0, b: 0 }, n: { w: 0, b: 0 }, b: { w: 0, b: 0 }, r: { w: 0, b: 0 }, q: { w: 0, b: 0 },
  };
  for (let i = 0; i < 64; i++) {
    const piece = pieceByteToChessJs(boardState[i]!);
    if (!piece || piece.toLowerCase() === "k") continue;
    const key = piece.toLowerCase();
    if (piece === piece.toUpperCase()) current[key]!.w++;
    else current[key]!.b++;
  }
  // byWhite = black pieces captured by white (shown next to white, as black glyphs)
  const byWhite: string[] = [];
  // byBlack = white pieces captured by black
  const byBlack: string[] = [];
  for (const key of Object.keys(startCounts)) {
    const missingBlack = startCounts[key]! - current[key]!.b;
    const missingWhite = startCounts[key]! - current[key]!.w;
    for (let i = 0; i < missingBlack; i++) byWhite.push(key);
    for (let i = 0; i < missingWhite; i++) byBlack.push(key.toUpperCase());
  }
  return { byWhite, byBlack };
}

const UNICODE: Record<string, string> = {
  p: "♟", n: "♞", b: "♝", r: "♜", q: "♛",
  P: "♙", N: "♘", B: "♗", R: "♖", Q: "♕",
};

export function pieceGlyph(letter: string): string {
  return UNICODE[letter] ?? letter;
}
