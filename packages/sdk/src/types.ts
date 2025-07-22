import {
  Rpc,
  Address,
  TransactionSigner,
  Instruction,
  GetAccountInfoApi,
} from "@solana/kit";
import {
  PieceType,
  TimeControl,
  GameStatus,
  GameResult,
  PlayerColor,
  SpecialMove,
  LastMove,
  CastlingRights,
} from "./generated";

export interface GameSettings {
  entryFee: number; // lamports
  timeControl?: TimeControl | null;
  ratedGame: boolean;
  allowDrawOffers: boolean;
}


export interface InitializeIntegratorParams {
  integrator: TransactionSigner;
  integratorId: Address;
  feeBasisPoints: number; // 500 = 5%
  feeVault: Address;
}

export interface InitializeIntegratorIx {
  instruction: Instruction;
  integratorConfigPDA: Address;
}

export interface CreateGameParams {
  rpc: Rpc<GetAccountInfoApi>;
  creator: TransactionSigner;
  integratorId: Address;
  tokenMint: Address;
  entryFee: bigint;
  timeControl?: TimeControl;
  ratedGame?: boolean;
  allowDrawOffers?: boolean;
}

export interface CreateGameIxs {
  instruction: Instruction;
  gameId: bigint;
  gameAccountAddress: Address;
}

export interface JoinGameParams {
  player: TransactionSigner;
  gameId: bigint;
  integratorId: Address;
  tokenMint: Address;
}

export interface JoinGameIxs {
  instruction: Instruction;
  gameAccountAddress: Address;
}

export interface MakeMoveParams {
  player: TransactionSigner;
  gameId: bigint;
  integratorId: Address;
  fromSquare: number | string; // Can accept square index or notation like "e4"
  toSquare: number | string;
  promotionPiece?: PieceType;
}

export interface MakeMoveIxs {
  instruction: Instruction;
}

export interface ClaimWinningsParams {
  rpc: Rpc<GetAccountInfoApi>;
  player: TransactionSigner;
  gameId: bigint;
  integratorId: Address;
  tokenMint: Address;
}

export interface ClaimWinningsIxs {
  instruction: Instruction;
  gameAccountAddress: Address;
}

export interface OfferDrawParams {
  player: TransactionSigner;
  gameId: bigint;
  integratorId: Address;
}

export interface OfferDrawIxs {
  instruction: Instruction;
  gameAccountAddress: Address;
}

export interface RejectDrawParams {
  player: TransactionSigner;
  gameId: bigint;
  integratorId: Address;
}

export interface RejectDrawIxs {
  instruction: Instruction;
  gameAccountAddress: Address;
}

export interface AcceptDrawParams {
  player: TransactionSigner;
  gameId: bigint;
  integratorId: Address;
}

export interface AcceptDrawIxs {
  instruction: Instruction;
  gameAccountAddress: Address;
}

export interface ForfeitParams {
  player: TransactionSigner;
  gameId: bigint;
  integratorId: Address;
}

export interface ForfeitIxs {
  instruction: Instruction;
  gameAccountAddress: Address;
}

export interface CancelParams {
  creator: TransactionSigner;
  gameId: bigint;
  integratorId: Address;
  tokenMint: Address;
}

export interface CancelGameIxs {
  instruction: Instruction;
  gameAccountAddress: Address;
}

export interface GameFilter {
  status?: GameStatus;
  player?: Address;
  minEntryFee?: number;
  maxEntryFee?: number;
  ratedOnly?: boolean;
  timeControlMin?: number;
  timeControlMax?: number;
}

export interface SdkResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  signature?: string;
}

export interface TransactionResult {
  signature: string;
  confirmed: boolean;
  slot?: number;
}

export interface Square {
  index: number;
  notation: string;
  file: string;
  rank: number;
  color: "light" | "dark";
}

export interface Piece {
  type: PieceType;
  color: PlayerColor;
  square: number;
  symbol: string;
  unicodeSymbol: string;
}

export interface GameState {
  board: Piece[];
  currentTurn: PlayerColor;
  moveCount: number;
  lastMove?: LastMove;
  castlingRights: CastlingRights;
  enPassantSquare?: number;
  inCheck: boolean;
  gameOver: boolean;
  result?: GameResult;
  winner?: PlayerColor;
}

export interface LegalMove {
  from: number;
  to: number;
  piece: PieceType;
  captured?: PieceType;
  promotion?: PieceType;
  special?: SpecialMove;
  notation: string;
}

export class ChessGameError extends Error {
  constructor(
    message: string,
    public code?: string,
    public programError?: any
  ) {
    super(message);
    this.name = "ChessGameError";
  }
}

export class TransactionError extends ChessGameError {
  constructor(message: string, public signature?: string) {
    super(message, "TRANSACTION_ERROR");
    this.name = "TransactionError";
  }
}

export class GameNotFoundError extends ChessGameError {
  constructor(gameId: number) {
    super(`Game with ID ${gameId} not found`, "GAME_NOT_FOUND");
    this.name = "GameNotFoundError";
  }
}

export class InvalidMoveError extends ChessGameError {
  constructor(from: string, to: string, reason?: string) {
    super(
      `Invalid move from ${from} to ${to}${reason ? `: ${reason}` : ""}`,
      "INVALID_MOVE"
    );
    this.name = "InvalidMoveError";
  }
}

export class InsufficientFundsError extends ChessGameError {
  constructor(required: number, available: number) {
    super(
      `Insufficient funds: required ${required} lamports, available ${available}`,
      "INSUFFICIENT_FUNDS"
    );
    this.name = "InsufficientFundsError";
  }
}
