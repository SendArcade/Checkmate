# Chess Game SDK: API Documentation

## Table of Contents

- [Core Functions](#core-functions)
  - [initializeProgramIx](#initializeprogramix)
  - [createGameIx](#creategameix)
  - [cancelGameIx](#cancelgameix)
  - [joinGameIx](#joingameix)
  - [makeMoveIx](#makemoveix)
  - [claimWinningsIx](#claimwinningsix)
  - [offerDrawIx](#offerdrawix)
  - [rejectDrawIx](#rejectdrawix)
  - [acceptDrawIx](#acceptdrawix)
  - [forfeitGameIx](#forfeitgameix)
- [State Functions](#state-functions)
  - [getGameRegistry](#getgameregistry)
  - [getGameAccount](#getgameaccount)
  - [getGameInfo](#getgameinfo)
  - [getGames](#getgames)
  - [getGameState](#getgamestate)
  - [getGameEscrowData](#getgameescrowdata)
  - [getLegalMoves](#getlegalmoves)
- [Utility Functions](#utility-functions)
  - [ChessUtils](#chessutils)
  - [PDA Functions](#pda-functions)
  - [Parser Functions](#parser-functions)

---

## Core Functions

### initializeProgramIx

Initializes the chess game program (admin only). This creates the global game registry.

#### Function

```typescript
async initializeProgramIx(): Promise<InitializeProgramIx>
```

#### Returns

```typescript
interface InitializeProgramIx {
  instruction: TransactionInstruction;
  gameRegistryAddress: PublicKey;
}
```

#### Example

```typescript
// Admin initialization (one-time setup)
const initIx = await chessSDK.initializeProgramIx();

const transaction = new Transaction().add(initIx.instruction);
const signature = await adminWallet.sendTransaction(transaction, connection);

console.log(`Program initialized. Registry: ${initIx.gameRegistryAddress}`);
```

#### Notes

- Only needs to be called once per program deployment
- Requires admin privileges
- Creates the global game registry account

---

### createGameIx

Creates a new chess game with specified parameters.

#### Function

```typescript
async createGameIx(params: CreateGameParams): Promise<CreateGameIxs>
```

#### Parameters

```typescript
interface CreateGameParams {
  entryFee: BN; // Entry fee in lamports
  timeControl?: TimeControl; // Optional time control settings
  ratedGame?: boolean; // Whether the game affects ratings
  allowDrawOffers?: boolean; // Whether draw offers are allowed
}

interface TimeControl {
  initialTime: number; // Initial time in seconds
  increment: number; // Time increment per move in seconds
  moveTimeLimit: number | null; // Maximum time per move (null = no limit)
}
```

#### Returns

```typescript
interface CreateGameIxs {
  instruction: TransactionInstruction;
  gameId: number; // The assigned game ID
  gameAccountAddress: PublicKey; // The game account address
}
```

#### Example

```typescript
const createParams = {
  entryFee: new BN(1_000_000), // 0.001 SOL
  timeControl: {
    initialTime: 600, // 10 minutes
    increment: 5, // 5 seconds per move
    moveTimeLimit: null,
  },
  ratedGame: true,
  allowDrawOffers: true,
};

const createGameIx = await chessSDK.createGameIx(createParams);

const transaction = new Transaction().add(createGameIx.instruction);
const signature = await wallet.sendTransaction(transaction, connection);

console.log(`Game created with ID: ${createGameIx.gameId}`);
```

#### Notes

- Entry fee must be non-negative
- Creates initial game state with starting position
- Automatically creates escrow and move history accounts
- Creator becomes the white player

---

### cancelGameIx

Cancels a game that hasn't started yet (waiting for second player).

#### Function

```typescript
async cancelGameIx(params: CancelParams): Promise<CancelGameIxs>
```

#### Parameters

```typescript
interface CancelParams {
  gameId: number; // The game ID to cancel
}
```

#### Returns

```typescript
interface CancelGameIxs {
  instruction: TransactionInstruction;
  gameAccountAddress: PublicKey;
}
```

#### Example

```typescript
const cancelIx = await chessSDK.cancelGameIx({ gameId: 1 });

const transaction = new Transaction().add(cancelIx.instruction);
const signature = await wallet.sendTransaction(transaction, connection);

console.log("Game cancelled successfully");
```

#### Notes

- Only the game creator can cancel
- Game must be in "WaitingForPlayer" status
- Refunds the entry fee to the creator

---

### joinGameIx

Joins an existing game as the second player.

#### Function

```typescript
async joinGameIx(params: JoinGameParams): Promise<JoinGameIxs>
```

#### Parameters

```typescript
interface JoinGameParams {
  gameId: number; // The game ID to join
}
```

#### Returns

```typescript
interface JoinGameIxs {
  instruction: TransactionInstruction;
  gameAccountAddress: PublicKey;
}
```

#### Example

```typescript
const joinIx = await chessSDK.joinGameIx({ gameId: 1 });

const transaction = new Transaction().add(joinIx.instruction);
const signature = await wallet.sendTransaction(transaction, connection);

console.log("Successfully joined the game");
```

#### Notes

- Game must be in "WaitingForPlayer" status
- Joiner becomes the black player
- Must deposit the same entry fee as the creator
- Game status changes to "InProgress" after joining

---

### makeMoveIx

Makes a chess move in an active game.

#### Function

```typescript
async makeMoveIx(params: MakeMoveParams): Promise<MakeMoveIxs>
```

#### Parameters

```typescript
interface MakeMoveParams {
  gameId: number; // The game ID
  fromSquare: number | string; // Source square (index or notation like "e2")
  toSquare: number | string; // Destination square (index or notation like "e4")
  promotionPiece?: PieceType; // Piece to promote to (for pawn promotion)
}
```

#### Returns

```typescript
interface MakeMoveIxs {
  instruction: TransactionInstruction;
}
```

#### Example

```typescript
// Using algebraic notation
const moveIx = await chessSDK.makeMoveIx({
  gameId: 1,
  fromSquare: "e2",
  toSquare: "e4",
});

// Using square indices
const moveIx2 = await chessSDK.makeMoveIx({
  gameId: 1,
  fromSquare: 12, // e2
  toSquare: 28, // e4
});

// Pawn promotion
const promotionMoveIx = await chessSDK.makeMoveIx({
  gameId: 1,
  fromSquare: "h7",
  toSquare: "h8",
  promotionPiece: PieceType.Queen,
});

const transaction = new Transaction().add(moveIx.instruction);
const signature = await wallet.sendTransaction(transaction, connection);
```

#### Notes

- Only the player whose turn it is can make a move
- Move validation is performed on-chain
- Supports all chess moves including castling, en passant, and promotion
- Updates game state and move history

---

### claimWinningsIx

Claims the prize pool after a game has finished.

#### Function

```typescript
async claimWinningsIx(params: ClaimWinningsParams): Promise<ClaimWinningsIxs>
```

#### Parameters

```typescript
interface ClaimWinningsParams {
  gameId: number; // The finished game ID
}
```

#### Returns

```typescript
interface ClaimWinningsIxs {
  instruction: TransactionInstruction;
  gameAccountAddress: PublicKey;
}
```

#### Example

```typescript
const claimIx = await chessSDK.claimWinningsIx({ gameId: 1 });

const transaction = new Transaction().add(claimIx.instruction);
const signature = await wallet.sendTransaction(transaction, connection);

console.log("Winnings claimed successfully");
```

#### Notes

- Game must be finished
- Only the winner can claim (or both players in case of draw)
- Distributes the escrow funds minus platform fees

---

### offerDrawIx

Offers a draw to the opponent.

#### Function

```typescript
async offerDrawIx(params: OfferDrawParams): Promise<OfferDrawIxs>
```

#### Parameters

```typescript
interface OfferDrawParams {
  gameId: number; // The game ID
}
```

#### Returns

```typescript
interface OfferDrawIxs {
  instruction: TransactionInstruction;
  gameAccountAddress: PublicKey;
}
```

#### Example

```typescript
const offerDrawIx = await chessSDK.offerDrawIx({ gameId: 1 });

const transaction = new Transaction().add(offerDrawIx.instruction);
const signature = await wallet.sendTransaction(transaction, connection);

console.log("Draw offer sent");
```

#### Notes

- Game must allow draw offers
- Cannot offer draw if one is already pending
- Opponent can accept or reject the offer

---

### rejectDrawIx

Rejects a pending draw offer.

#### Function

```typescript
async rejectDrawIx(params: RejectDrawParams): Promise<RejectDrawIxs>
```

#### Parameters

```typescript
interface RejectDrawParams {
  gameId: number; // The game ID
}
```

#### Returns

```typescript
interface RejectDrawIxs {
  instruction: TransactionInstruction;
  gameAccountAddress: PublicKey;
}
```

#### Example

```typescript
const rejectDrawIx = await chessSDK.rejectDrawIx({ gameId: 1 });

const transaction = new Transaction().add(rejectDrawIx.instruction);
const signature = await wallet.sendTransaction(transaction, connection);

console.log("Draw offer rejected");
```

#### Notes

- Must have a pending draw offer
- Only the recipient of the offer can reject
- Clears the pending draw offer

---

### acceptDrawIx

Accepts a pending draw offer, ending the game in a draw.

#### Function

```typescript
async acceptDrawIx(params: AcceptDrawParams): Promise<AcceptDrawIxs>
```

#### Parameters

```typescript
interface AcceptDrawParams {
  gameId: number; // The game ID
}
```

#### Returns

```typescript
interface AcceptDrawIxs {
  instruction: TransactionInstruction;
  gameAccountAddress: PublicKey;
}
```

#### Example

```typescript
const acceptDrawIx = await chessSDK.acceptDrawIx({ gameId: 1 });

const transaction = new Transaction().add(acceptDrawIx.instruction);
const signature = await wallet.sendTransaction(transaction, connection);

console.log("Draw accepted - game ended");
```

#### Notes

- Must have a pending draw offer
- Only the recipient of the offer can accept
- Ends the game with result "DrawByAgreement"
- Both players can claim their entry fees back

---

### forfeitGameIx

Forfeits the game, giving the win to the opponent.

#### Function

```typescript
async forfeitGameIx(params: ForfeitParams): Promise<ForfeitIxs>
```

#### Parameters

```typescript
interface ForfeitParams {
  gameId: number; // The game ID
}
```

#### Returns

```typescript
interface ForfeitIxs {
  instruction: TransactionInstruction;
  gameAccountAddress: PublicKey;
}
```

#### Example

```typescript
const forfeitIx = await chessSDK.forfeitGameIx({ gameId: 1 });

const transaction = new Transaction().add(forfeitIx.instruction);
const signature = await wallet.sendTransaction(transaction, connection);

console.log("Game forfeited");
```

#### Notes

- Can only forfeit your own game
- Immediately ends the game
- Opponent wins and can claim the full prize pool

---

## State Functions

### getGameRegistry

Fetches the global game registry data.

#### Function

```typescript
async getGameRegistry(): Promise<GameRegistryData>
```

#### Returns

```typescript
interface GameRegistryData {
  totalGamesCreated: number; // Total games ever created
  activeGamesCount: number; // Currently active games
  totalVolume: number; // Total volume processed
  platformFeesCollected: number; // Platform fees collected
  nextGameId: number; // Next game ID to be assigned
  registryBump: number; // PDA bump seed
}
```

#### Example

```typescript
const registry = await chessSDK.getGameRegistry();

console.log(`Total games: ${registry.totalGamesCreated}`);
console.log(`Active games: ${registry.activeGamesCount}`);
console.log(`Next game ID: ${registry.nextGameId}`);
```

---

### getGameAccount

Fetches detailed game account data.

#### Function

```typescript
async getGameAccount(gameId: number): Promise<GameAccountData | null>
```

#### Parameters

- `gameId`: The game ID to fetch

#### Returns

```typescript
interface GameAccountData {
  gameId: number;
  bump: number;
  playerWhite: PublicKey;
  playerBlack?: PublicKey;
  playerWhiteDeposited: boolean;
  playerBlackDeposited: boolean;
  gameStatus: GameStatus;
  currentTurn: PlayerColor;
  boardState: number[]; // 64-element array representing the board
  moveCount: number;
  halfmoveClock: number;
  fullmoveNumber: number;
  castlingRights: CastlingRights;
  enPassantSquare?: number;
  kingWhiteSquare: number;
  kingBlackSquare: number;
  lastMove?: LastMove;
  entryFee: number;
  totalPrizePool: number;
  platformFeePercentage: number;
  winner?: PublicKey;
  gameResult: GameResult;
  createdAt: number;
  startedAt?: number;
  lastMoveAt?: number;
  finishedAt?: number;
  // ... more fields
}
```

#### Example

```typescript
const gameData = await chessSDK.getGameAccount(1);

if (gameData) {
  console.log(`Game status: ${gameData.gameStatus}`);
  console.log(`Current turn: ${gameData.currentTurn}`);
  console.log(`Move count: ${gameData.moveCount}`);
}
```

---

### getGameInfo

Fetches complete game information including escrow and move history.

#### Function

```typescript
async getGameInfo(gameId: number): Promise<GameInfo | null>
```

#### Returns

```typescript
interface GameInfo {
  gameAccount: PublicKey;
  gameData: GameAccountData;
  escrowData: GameEscrowData;
  moveHistoryData: MoveHistoryData;
}
```

#### Example

```typescript
const gameInfo = await chessSDK.getGameInfo(1);

if (gameInfo) {
  console.log("Game data:", gameInfo.gameData);
  console.log("Escrow balance:", gameInfo.escrowData.totalDeposited);
  console.log("Move history:", gameInfo.moveHistoryData.moves);
}
```

---

### getGames

Fetches multiple games with optional filtering.

#### Function

```typescript
async getGames(filters?: Buffer | GetProgramAccountsFilter[]): Promise<GameAccountData[]>
```

#### Parameters

- `filters`: Optional filters for the query

#### Example

```typescript
// Get all games
const allGames = await chessSDK.getGames();

// Get games with custom filters
const activeGames = await chessSDK.getGames([
  {
    memcmp: {
      offset: 8, // Offset for game status
      bytes: "inProgress",
    },
  },
]);

console.log(`Found ${allGames.length} total games`);
```

---

### getGameState

Gets the current game state formatted for chess engines.

#### Function

```typescript
async getGameState(gameId: number): Promise<GameState | null>
```

#### Returns

```typescript
interface GameState {
  board: Piece[]; // Array of pieces on the board
  currentTurn: PlayerColor;
  moveCount: number;
  lastMove?: LastMove;
  castlingRights: CastlingRights;
  enPassantSquare?: number;
  inCheck: boolean; // Whether current player is in check
  gameOver: boolean;
  result?: GameResult;
  winner?: PlayerColor;
}
```

#### Example

```typescript
const gameState = await chessSDK.getGameState(1);

if (gameState) {
  console.log(`Current turn: ${gameState.currentTurn}`);
  console.log(`In check: ${gameState.inCheck}`);
  console.log(`Game over: ${gameState.gameOver}`);

  // Display board
  gameState.board.forEach((piece) => {
    console.log(`${piece.type} at ${piece.square}`);
  });
}
```

---

### getGameEscrowData

Fetches escrow data for a specific game.

#### Function

```typescript
async getGameEscrowData(gameId: number): Promise<GameEscrowData | null>
```

#### Returns

```typescript
interface GameEscrowData {
  gameAccount: PublicKey;
  escrowBump: number;
  totalDeposited: number; // Total deposited in lamports
  whiteDeposit: number;
  blackDeposit: number;
  platformFeeReserved: number;
  isLocked: boolean;
  whiteClaimed: boolean;
  blackClaimed: boolean;
  whiteClaimedAmount: number;
  blackClaimedAmount: number;
  distributionComplete: boolean;
}
```

#### Example

```typescript
const escrowData = await chessSDK.getGameEscrowData(1);

if (escrowData) {
  console.log(`Total deposited: ${escrowData.totalDeposited} lamports`);
  console.log(`White claimed: ${escrowData.whiteClaimed}`);
  console.log(`Black claimed: ${escrowData.blackClaimed}`);
}
```

---

### getLegalMoves

Gets all legal moves for the current position or from a specific square.

#### Function

```typescript
async getLegalMoves(gameId: number, square?: number): Promise<LegalMove[]>
```

#### Parameters

- `gameId`: The game ID
- `square`: Optional specific square to get moves from

#### Returns

```typescript
interface LegalMove {
  from: number; // Source square index
  to: number; // Destination square index
  piece: PieceType; // Piece being moved
  captured?: PieceType; // Captured piece (if any)
  promotion?: PieceType; // Promotion piece (if any)
  special?: SpecialMove; // Special move type
  notation: string; // Algebraic notation
}
```

#### Example

```typescript
// Get all legal moves
const allMoves = await chessSDK.getLegalMoves(1);
console.log(
  "All legal moves:",
  allMoves.map((m) => m.notation)
);

// Get moves from e2 square (index 12)
const movesFromE2 = await chessSDK.getLegalMoves(1, 12);
console.log(
  "Moves from e2:",
  movesFromE2.map((m) => m.notation)
);
```

---

## Utility Functions

### ChessUtils

A comprehensive utility class for chess operations.

#### Square Conversion

```typescript
const utils = new ChessUtils();

// Convert notation to index
const index = utils.squareToIndex("e4"); // Returns 28
const notation = utils.indexToSquare(28); // Returns "e4"

// Get file and rank
const { file, rank } = utils.getFileRank(28); // { file: 4, rank: 3 }
const isLight = utils.isLightSquare(28); // true
```

#### Piece Operations

```typescript
// Extract piece information from board byte
const pieceType = utils.getPieceType(0x15); // PieceType.Pawn
const pieceColor = utils.getPieceColor(0x15); // PlayerColor.White
const symbol = utils.getPieceSymbol(0x15); // "♙"
const name = utils.getPieceName(0x15); // "white pawn"

// Encode piece
const encoded = utils.encodePiece(PieceType.King, PlayerColor.Black); // 0x26
```

#### Board Operations

```typescript
// Parse board state
const pieces = utils.parseBoard(boardState);
const piece = utils.getPieceAt(boardState, 28);

// Display board in console
utils.displayBoard(boardState, "Current Position");
```

#### Move Validation

```typescript
// Validate moves
const isValid = utils.isValidMove(
  boardState,
  12, // from e2
  28, // to e4
  PlayerColor.White,
  castlingRights,
  enPassantSquare
);

// Check if move leaves king in check
const leavesInCheck = utils.moveLeavesKingInCheck(
  boardState,
  12,
  28,
  PlayerColor.White
);

// Get legal moves
const legalMoves = utils.getLegalMoves(
  boardState,
  PlayerColor.White,
  castlingRights,
  enPassantSquare
);
```

#### Game Analysis

```typescript
// Check game state
const inCheck = utils.isKingInCheck(boardState, PlayerColor.White);
const kingSquare = utils.findKing(boardState, PlayerColor.White);
const isAttacked = utils.isSquareAttacked(boardState, 28, PlayerColor.White);
```

---

### PDA Functions

Functions to generate Program Derived Addresses.

```typescript
import {
  getGameRegistryPDA,
  getGameAccountPDA,
  getGameEscrowPDA,
  getMoveHistoryPDA,
} from "@your-org/chess-game-sdk";

// Get PDAs
const [registryPDA, registryBump] = getGameRegistryPDA();
const [gameAccountPDA, gameAccountBump] = getGameAccountPDA(gameId);
const [escrowPDA, escrowBump] = getGameEscrowPDA(gameAccountPDA);
const [historyPDA, historyBump] = getMoveHistoryPDA(gameAccountPDA);
```

---

### Parser Functions

Functions to parse on-chain data into TypeScript types.

```typescript
import {
  parseGameAccountData,
  parseGameEscrowData,
  parseMoveHistoryData,
} from "@your-org/chess-game-sdk";

// Parse account data
const gameData = parseGameAccountData(rawAccountData);
const escrowData = parseGameEscrowData(rawEscrowData);
const historyData = parseMoveHistoryData(rawHistoryData);
```

---

## Error Handling

The SDK provides comprehensive error types:

```typescript
// Custom error types
ChessGameError; // Base error class
TransactionError; // Transaction-related errors
GameNotFoundError; // Game not found
InvalidMoveError; // Invalid chess move
InsufficientFundsError; // Insufficient funds for entry fee

// Usage
try {
  const moveIx = await chessSDK.makeMoveIx(params);
} catch (error) {
  if (error instanceof InvalidMoveError) {
    console.log("Invalid move:", error.message);
  } else if (error instanceof GameNotFoundError) {
    console.log("Game not found");
  }
}
```

---

## Constants

```typescript
import { CHESS_CONSTANTS, PIECE_SYMBOLS } from "@your-org/chess-game-sdk";

// Chess constants
CHESS_CONSTANTS.BOARD_SIZE; // 64
CHESS_CONSTANTS.FILES; // ["a", "b", "c", ...]
CHESS_CONSTANTS.RANKS; // [1, 2, 3, ...]
CHESS_CONSTANTS.STARTING_FEN; // Starting position FEN
CHESS_CONSTANTS.DEFAULT_RATING; // 1200
CHESS_CONSTANTS.MAX_MOVES; // 500

// Unicode piece symbols
PIECE_SYMBOLS[PieceType.King].white; // "♔"
PIECE_SYMBOLS[PieceType.Queen].black; // "♛"
```
