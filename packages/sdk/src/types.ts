import "@solana/wallet-adapter-react-ui/styles.css";
import {
  PublicKey,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";
import { BN } from "@coral-xyz/anchor";

// =============================================================================
// CORE TYPES
// =============================================================================

export interface ChessGameConfig {
  programId: PublicKey;
  network: "mainnet-beta" | "testnet" | "devnet" | "localnet";
  rpcEndpoint?: string;
}

export interface TimeControl {
  initialTime: number; // seconds
  increment: number; // seconds per move
  moveTimeLimit: number | null; // optional max seconds per move
}

export interface GameSettings {
  entryFee: number; // lamports
  timeControl?: TimeControl | null;
  ratedGame: boolean;
  allowDrawOffers: boolean;
}

export enum GameStatus {
  WaitingForPlayer = "waitingForPlayer",
  InProgress = "inProgress",
  Finished = "finished",
  Cancelled = "cancelled",
  Disputed = "disputed",
  TimedOut = "timedOut",
}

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

export enum PlayerColor {
  White = "white",
  Black = "black",
}

export enum PieceType {
  Empty = "empty",
  Pawn = "pawn",
  Rook = "rook",
  Knight = "knight",
  Bishop = "bishop",
  Queen = "queen",
  King = "king",
}

export enum SpecialMove {
  None = "none",
  Castling = "castling",
  EnPassant = "enPassant",
  Promotion = "promotion",
}

// =============================================================================
// ACCOUNT DATA INTERFACES
// =============================================================================

export interface GameAccountData {
  // PDA info
  gameId: number;
  bump: number;
  integratorId: PublicKey;

  // Players
  playerWhite: PublicKey;
  playerBlack?: PublicKey;
  playerWhiteDeposited: boolean;
  playerBlackDeposited: boolean;

  // Game State
  gameStatus: GameStatus;
  currentTurn: PlayerColor;
  boardState: number[];
  moveCount: number;
  halfmoveClock: number;
  fullmoveNumber: number;

  // Chess-specific state
  castlingRights: CastlingRights;
  enPassantSquare?: number;
  kingWhiteSquare: number;
  kingBlackSquare: number;
  lastMove?: LastMove;

  // Financial
  tokenMint: PublicKey;
  tokenVault: PublicKey;
  entryFee: number;
  totalPrizePool: number;

  // Game Outcome
  winner?: PublicKey;
  gameResult: GameResult;

  // Timing
  createdAt: number;
  startedAt?: number;
  lastMoveAt?: number;
  finishedAt?: number;
  moveTimeLimit?: number;
  totalTimeLimitWhite?: number;
  totalTimeLimitBlack?: number;
  timeUsedWhite: number;
  timeUsedBlack: number;

  // Game Settings
  ratedGame: boolean;
  allowDrawOffers: boolean;

  // draw
  drawOfferPending: boolean;
  drawOfferedBy?: PlayerColor;
  drawOfferedAt?: number;

  // game escrow
  totalDeposited: number;
  whiteDeposit: number;
  blackDeposit: number;
  isLocked: boolean;
  whiteClaimed: boolean;
  blackClaimed: boolean;
  whiteClaimedAmount: number;
  blackClaimedAmount: number;
  distributionComplete: boolean;
}

// export interface GameEscrowData {
//   gameAccount: PublicKey;
//   escrowBump: number;
//   totalDeposited: number;
//   whiteDeposit: number;
//   blackDeposit: number;
//   platformFeeReserved: number;
//   isLocked: boolean;
//   whiteClaimed: boolean;
//   blackClaimed: boolean;
//   whiteClaimedAmount: number;
//   blackClaimedAmount: number;
//   distributionComplete: boolean;
// }

// export interface PlayerProfileData {
//   player: PublicKey;
//   profileBump: number;
//   gamesPlayed: number;
//   gamesWon: number;
//   gamesLost: number;
//   gamesDrawn: number;
//   totalEarnings: number;
//   totalLosses: number;
//   currentRating: number;
//   peakRating: number;
//   ratingHistory: RatingChange[];
//   username: string;
//   countryCode?: string;
//   createdAt: number;
//   lastActive: number;
//   preferredTimeControl?: TimeControl;
//   autoAcceptChallenges: boolean;
// }

export interface MoveHistoryData {
  gameAccount: PublicKey;
  historyBump: number;
  moves: ChessMove[];
}

export interface PlatformConfig {
  authority: PublicKey;
  feeVault: PublicKey;
  feeBasisPoints: number; // 500 = 5%
  bump: number;
}

export interface IntegratorConfig {
  integratorId: PublicKey;
  integrator: PublicKey;
  feeBasisPoints: number; // 500 = 5%
  feeVault: PublicKey;
  totalGamesCreated: number;
  activeGamesCount: number;
  totalVolume: number;
  platformFeesCollected: number;
  nextGameId: number;
  bump: number;
}

// =============================================================================
// SUPPORTING STRUCTURES
// =============================================================================

export interface CastlingRights {
  whiteKingside: boolean;
  whiteQueenside: boolean;
  blackKingside: boolean;
  blackQueenside: boolean;
}

export interface LastMove {
  fromSquare: number;
  toSquare: number;
  pieceMoved: number;
  capturedPiece?: number;
  specialMove: SpecialMove;
}

export interface ChessMove {
  fromSquare: number;
  toSquare: number;
  pieceMoved: PieceType;
  capturedPiece?: PieceType;
  promotionPiece?: PieceType;
  specialMove: SpecialMove;
  timestamp: number;
}

export interface RatingChange {
  oldRating: number;
  newRating: number;
  opponentRating: number;
  timestamp: number;
  gameResult: GameResult;
}

// =============================================================================
// API INTERFACES
// =============================================================================

export interface InitializeIntegratorParams {
  integrator: PublicKey;
  integratorId: PublicKey;
  feeBasisPoints: number; // 500 = 5%
  feeVault: PublicKey;
}

export interface InitializeIntegratorIx {
  instruction: TransactionInstruction;
  integratorConfigPDA: PublicKey;
}

export interface CreateGameParams {
  creator: PublicKey;
  integratorId: PublicKey;
  tokenMint: PublicKey;
  entryFee: BN;
  timeControl?: TimeControl;
  ratedGame?: boolean;
  allowDrawOffers?: boolean;
}

export interface CreateGameIxs {
  instruction: TransactionInstruction;
  gameId: number;
  gameAccountAddress: PublicKey;
}

export interface JoinGameParams {
  player: PublicKey;
  gameId: number;
  integratorId: PublicKey;
  tokenMint: PublicKey;
}

export interface JoinGameIxs {
  instruction: TransactionInstruction;
  gameAccountAddress: PublicKey;
}

export interface MakeMoveParams {
  player: PublicKey;
  gameId: number;
  integratorId: PublicKey;
  fromSquare: number | string; // Can accept square index or notation like "e4"
  toSquare: number | string;
  promotionPiece?: PieceType;
}

export interface MakeMoveIxs {
  instruction: TransactionInstruction;
}

export interface ClaimWinningsParams {
  player: PublicKey;
  gameId: number;
  integratorId: PublicKey;
  tokenMint: PublicKey;
}

export interface ClaimWinningsIxs {
  instruction: TransactionInstruction;
  gameAccountAddress: PublicKey;
}

export interface OfferDrawParams {
  player: PublicKey;
  gameId: number;
  integratorId: PublicKey;
}

export interface OfferDrawIxs {
  instruction: TransactionInstruction;
  gameAccountAddress: PublicKey;
}

export interface RejectDrawParams {
  player: PublicKey;
  gameId: number;
  integratorId: PublicKey;
}

export interface RejectDrawIxs {
  instruction: TransactionInstruction;
  gameAccountAddress: PublicKey;
}

export interface AcceptDrawParams {
  player: PublicKey;
  gameId: number;
  integratorId: PublicKey;
}

export interface AcceptDrawIxs {
  instruction: TransactionInstruction;
  gameAccountAddress: PublicKey;
}

export interface ForfeitParams {
  player: PublicKey;
  gameId: number;
  integratorId: PublicKey;
}

export interface ForfeitIxs {
  instruction: TransactionInstruction;
  gameAccountAddress: PublicKey;
}

export interface CancelParams {
  creator: PublicKey;
  gameId: number;
  integratorId: PublicKey;
}

export interface CancelGameIxs {
  instruction: TransactionInstruction;
  gameAccountAddress: PublicKey;
}

export interface GameFilter {
  status?: GameStatus;
  player?: PublicKey;
  minEntryFee?: number;
  maxEntryFee?: number;
  ratedOnly?: boolean;
  timeControlMin?: number;
  timeControlMax?: number;
}

// =============================================================================
// EVENT INTERFACES
// =============================================================================

export interface GameEvent {
  type: string;
  gameId: number;
  timestamp: number;
  data: any;
}

export interface GameCreatedEvent extends GameEvent {
  type: "gameCreated";
  data: {
    creator: PublicKey;
    entryFee: number;
    gameSettings: GameSettings;
  };
}

export interface PlayerJoinedEvent extends GameEvent {
  type: "playerJoined";
  data: {
    player: PublicKey;
    color: PlayerColor;
  };
}

export interface MoveMadeEvent extends GameEvent {
  type: "moveMade";
  data: {
    player: PublicKey;
    move: ChessMove;
    boardState: number[];
  };
}

export interface GameEndedEvent extends GameEvent {
  type: "gameEnded";
  data: {
    result: GameResult;
    winner?: PublicKey;
    reason: string;
  };
}

// =============================================================================
// SDK RESPONSE INTERFACES
// =============================================================================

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

export interface GameInfo {
  gameAccount: PublicKey;
  gameData: GameAccountData;
  moveHistoryData: MoveHistoryData;
}

// export interface PlayerStats {
//   winRate: number;
//   averageRating: number;
//   totalGames: number;
//   currentStreak: number;
//   favoriteTimeControl?: TimeControl;
// }

// =============================================================================
// CHESS UTILITY TYPES
// =============================================================================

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

// =============================================================================
// ERROR TYPES
// =============================================================================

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

// =============================================================================
// CONSTANTS
// =============================================================================

// export const CHESS_CONSTANTS = {
//   BOARD_SIZE: 64,
//   FILES: ["a", "b", "c", "d", "e", "f", "g", "h"],
//   RANKS: [1, 2, 3, 4, 5, 6, 7, 8],
//   STARTING_FEN: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
//   DEFAULT_RATING: 1200,
//   MAX_MOVES: 500,
//   SEEDS: {
//     GAME_REGISTRY: "game_registry",
//     // GAME: "game",
//     GAME: "chess_game",
//     GAME_ESCROW: "game_escrow",
//     PLAYER_PROFILE: "player_profile",
//     MOVE_HISTORY: "move_history",
//   },
// } as const;

// export const PIECE_SYMBOLS = {
//   [PieceType.Pawn]: { white: "♙", black: "♟" },
//   [PieceType.Rook]: { white: "♖", black: "♜" },
//   [PieceType.Knight]: { white: "♘", black: "♞" },
//   [PieceType.Bishop]: { white: "♗", black: "♝" },
//   [PieceType.Queen]: { white: "♕", black: "♛" },
//   [PieceType.King]: { white: "♔", black: "♚" },
//   [PieceType.Empty]: { white: "·", black: "·" },
// } as const;

export type TxBuilder = Promise<Transaction>;
