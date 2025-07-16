import { IdlTypes } from "@coral-xyz/anchor";
import { Chess } from "../../target/types/chess";
import {
  GameResult,
  GameStatus,
  PieceType,
  PlayerColor,
  SpecialMove,
} from "./constants";

export function parseGameStatus(
  status: IdlTypes<Chess>["gameStatus"]
): GameStatus {
  if (status.waitingForPlayer) return GameStatus.WaitingForPlayer;
  if (status.inProgress) return GameStatus.InProgress;
  if (status.finished) return GameStatus.Finished;
  if (status.cancelled) return GameStatus.Cancelled;
  if (status.disputed) return GameStatus.Disputed;
  if (status.timedOut) return GameStatus.TimedOut;
  return GameStatus.WaitingForPlayer;
}

export function parsePlayerColor(
  color: IdlTypes<Chess>["playerColor"]
): PlayerColor {
  return color.white ? PlayerColor.White : PlayerColor.Black;
}

export function parseGameResult(
  result: IdlTypes<Chess>["gameResult"]
): GameResult {
  const keys = Object.keys(result);
  return (keys[0] as GameResult) || GameResult.None;
}

export function parsePieceType(piece: IdlTypes<Chess>["pieceType"]): PieceType {
  const keys = Object.keys(piece);
  return (keys[0] as PieceType) || PieceType.Empty;
}

export function parseSpecialMove(
  move: IdlTypes<Chess>["specialMove"]
): SpecialMove {
  const keys = Object.keys(move);
  return (keys[0] as SpecialMove) || SpecialMove.None;
}

export function getPieceTypeValue(type: PieceType): number {
  switch (type) {
    case PieceType.Empty:
      return 0;
    case PieceType.Pawn:
      return 1;
    case PieceType.Knight:
      return 2;
    case PieceType.Bishop:
      return 3;
    case PieceType.Rook:
      return 4;
    case PieceType.Queen:
      return 5;
    case PieceType.King:
      return 6;
    default:
      return 0;
  }
}

export function displayBoard(boardState: number[], title?: string): void {
  if (title) {
    console.log(`\n${title}`);
  }

  console.log("  ┌─────────────────────────────────┐");

  // Display ranks 8 to 1 (from top to bottom)
  for (let rank = 7; rank >= 0; rank--) {
    let rankDisplay = `${rank + 1} │ `;

    for (let file = 0; file < 8; file++) {
      const square = rank * 8 + file;
      const piece = getPieceSymbol(boardState[square]);
      rankDisplay += `${piece} `;

      // Add vertical separator between files
      if (file < 7) {
        rankDisplay += " ";
      }
    }

    rankDisplay += "│";
    console.log(rankDisplay);
  }

  console.log("  └─────────────────────────────────┘");
  console.log("    a  b  c  d  e  f  g  h");
}

function getPieceSymbol(pieceByte: number): string {
  if (pieceByte === 0) return "·"; // Empty square

  const pieceType = pieceByte & 0x0f;
  const isWhite = (pieceByte & 0x10) !== 0;

  const whiteSymbols = {
    1: "♙", // Pawn
    2: "♘", // Knight
    3: "♗", // Bishop
    4: "♖", // Rook
    5: "♕", // Queen
    6: "♔", // King
  };

  const blackSymbols = {
    1: "♟", // Pawn
    2: "♞", // Knight
    3: "♝", // Bishop
    4: "♜", // Rook
    5: "♛", // Queen
    6: "♚", // King
  };

  const symbols = isWhite ? whiteSymbols : blackSymbols;
  return symbols[pieceType] || "?";
}
