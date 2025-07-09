import { IdlAccounts, IdlTypes } from "@coral-xyz/anchor";
import {
  PlatformConfig,
  IntegratorConfig,
  ChessMove,
  GameAccountData,
  GameResult,
  GameStatus,
  MoveHistoryData,
  PieceType,
  PlayerColor,
  SpecialMove,
} from "./types";
import { Chess } from "./idl/chess";

export function parsePlatformConfigAccountData(
  data: IdlAccounts<Chess>["platformConfig"]
): PlatformConfig {
  return {
    authority: data.authority,
    feeVault: data.feeVault,
    feeBasisPoints: data.feeBasisPoints,
    bump: data.bump,
  };
}

export function parseIntegratorConfigAccountData(
  data: IdlAccounts<Chess>["integratorConfig"]
): IntegratorConfig {
  return {
    integratorId: data.integratorId,
    integrator: data.integrator,
    feeBasisPoints: data.feeBasisPoints,
    feeVault: data.feeVault,
    totalGamesCreated: data.totalGamesCreated.toNumber(),
    activeGamesCount: data.activeGamesCount,
    totalVolume: data.totalVolume.toNumber(),
    platformFeesCollected: data.platformFeesCollected.toNumber(),
    nextGameId: data.nextGameId.toNumber(),
    bump: data.bump,
  };
}

export function parseGameAccountData(
  data: IdlAccounts<Chess>["gameAccount"]
): GameAccountData {
  return {
    // PDA info
    gameId: data.gameId.toNumber(),
    bump: data.bump,
    integratorId: data.integratorId,

    // Players
    playerWhite: data.playerWhite,
    playerBlack: data.playerBlack || undefined,
    playerWhiteDeposited: data.playerWhiteDeposited,
    playerBlackDeposited: data.playerBlackDeposited,

    // Game State
    gameStatus: parseGameStatus(data.gameStatus),
    currentTurn: parsePlayerColor(data.currentTurn),
    boardState: Array.from(data.boardState),
    moveCount: data.moveCount,
    halfmoveClock: data.halfmoveClock,
    fullmoveNumber: data.fullmoveNumber,

    // Chess-specific state
    castlingRights: data.castlingRights,
    enPassantSquare: data.enPassantSquare || undefined,
    kingWhiteSquare: data.kingWhiteSquare,
    kingBlackSquare: data.kingBlackSquare,
    lastMove: data.lastMove
      ? {
          ...data.lastMove,
          specialMove: parseSpecialMove(data.lastMove.specialMove),
        }
      : undefined,

    // Financial
    tokenMint: data.tokenMint,
    tokenVault: data.tokenVault,
    entryFee: data.entryFee.toNumber(),
    totalPrizePool: data.totalPrizePool.toNumber(),

    // Game Outcome
    winner: data.winner || undefined,
    gameResult: parseGameResult(data.gameResult),

    // Timing
    createdAt: data.createdAt.toNumber(),
    startedAt: data.startedAt ? data.startedAt.toNumber() : undefined,
    lastMoveAt: data.lastMoveAt ? data.lastMoveAt.toNumber() : undefined,
    finishedAt: data.finishedAt ? data.finishedAt.toNumber() : undefined,
    moveTimeLimit: data.moveTimeLimit || undefined,
    totalTimeLimitWhite: data.totalTimeLimitWhite || undefined,
    totalTimeLimitBlack: data.totalTimeLimitBlack || undefined,
    timeUsedWhite: data.timeUsedWhite,
    timeUsedBlack: data.timeUsedBlack,

    // Game Settings
    ratedGame: data.ratedGame,
    allowDrawOffers: data.allowDrawOffers,

    // draw
    drawOfferPending: data.drawOfferPending || false,
    drawOfferedAt: data.drawOfferedAt
      ? data.drawOfferedAt.toNumber()
      : undefined,
    drawOfferedBy: data.drawOfferedBy
      ? this.parsePlayerColor(data.drawOfferedBy)
      : undefined,

    // game escrow
    totalDeposited: data.totalDeposited.toNumber(),
    whiteDeposit: data.whiteDeposit.toNumber(),
    blackDeposit: data.blackDeposit.toNumber(),
    isLocked: data.isLocked,
    whiteClaimed: data.whiteClaimed,
    blackClaimed: data.blackClaimed,
    whiteClaimedAmount: data.whiteClaimedAmount.toNumber(),
    blackClaimedAmount: data.blackClaimedAmount.toNumber(),
    distributionComplete: data.distributionComplete,
  };
}

// export function parseGameEscrowData(
//   data: IdlAccounts<Chess>["gameEscrow"]
// ): GameEscrowData {
//   return {
//     gameAccount: data.gameAccount,
//     escrowBump: data.escrowBump,
//     totalDeposited: data.totalDeposited.toNumber(),
//     whiteDeposit: data.whiteDeposit.toNumber(),
//     blackDeposit: data.blackDeposit.toNumber(),
//     platformFeeReserved: data.platformFeeReserved.toNumber(),
//     isLocked: data.isLocked,
//     whiteClaimed: data.whiteClaimed,
//     blackClaimed: data.blackClaimed,
//     whiteClaimedAmount: data.whiteClaimedAmount.toNumber(),
//     blackClaimedAmount: data.blackClaimedAmount.toNumber(),
//     distributionComplete: data.distributionComplete,
//   };
// }

export function parseMoveHistoryData(
  data: IdlAccounts<Chess>["moveHistory"]
): MoveHistoryData {
  return {
    gameAccount: data.gameAccount,
    historyBump: data.historyBump,
    moves: data.moves.map(parseChessMove),
  };
}

export function pieceTypeToNumber(piece: IdlTypes<Chess>["pieceType"]): number {
  const parsedPiece = parsePieceType(piece);

  switch (parsedPiece) {
    case PieceType.Empty:
      return 0;
    case PieceType.Pawn:
      return 1;
    case PieceType.Rook:
      return 2;
    case PieceType.Knight:
      return 3;
    case PieceType.Bishop:
      return 4;
    case PieceType.Queen:
      return 5;
    case PieceType.King:
      return 6;
    default:
      throw new Error(`Unknown piece type: ${parsedPiece}`);
  }
}

export function pieceTypeFromNumber(num: number): PieceType {
  switch (num) {
    case 0:
      return PieceType.Empty;
    case 1:
      return PieceType.Pawn;
    case 2:
      return PieceType.Rook;
    case 3:
      return PieceType.Knight;
    case 4:
      return PieceType.Bishop;
    case 5:
      return PieceType.Queen;
    case 6:
      return PieceType.King;
    default:
      throw new Error(`Unknown piece type number: ${num}`);
  }
}

export function specialMoveFromNumber(num: number): SpecialMove {
  switch (num) {
    case 0:
      return SpecialMove.None;
    case 1:
      return SpecialMove.Castling;
    case 2:
      return SpecialMove.EnPassant;
    case 3:
      return SpecialMove.Promotion;
    default:
      throw new Error(`Unknown special move number: ${num}`);
  }
}

export function parseChessMove(data: IdlTypes<Chess>["chessMove"]): ChessMove {
  return {
    fromSquare: data.fromSquare,
    toSquare: data.toSquare,
    pieceMoved: pieceTypeFromNumber(data.pieceMoved),
    capturedPiece: data.capturedPiece
      ? pieceTypeFromNumber(data.capturedPiece)
      : undefined,
    promotionPiece: data.promotionPiece
      ? pieceTypeFromNumber(data.promotionPiece)
      : undefined,
    specialMove: specialMoveFromNumber(data.specialMove),
    timestamp: data.timestamp.toNumber(),
  };
}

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
