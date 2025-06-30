# Chess Game SDK

A TypeScript SDK for interacting with the Chess Game program on Solana blockchain.

## Overview

This SDK provides a comprehensive set of tools and methods to interact with a chess game program deployed on Solana. It simplifies common operations like creating games, making moves, managing escrow, handling draw offers, and tracking game state with full chess rule validation.

## Features

- ♟️ **Complete Chess Implementation**: Full chess rule validation with support for all special moves
- 🎮 **Game Management**: Create, join, cancel, and manage chess games
- 💰 **Escrow System**: Secure handling of entry fees and prize distribution
- 🕐 **Time Controls**: Support for various time control formats
- 🤝 **Draw System**: Offer, accept, and reject draw proposals
- 📊 **Game Analytics**: Comprehensive game state tracking and move history
- 🔐 **Type Safety**: Full TypeScript support with comprehensive type definitions

## Installation

```bash
npm install @your-org/chess-game-sdk
# or
yarn add @your-org/chess-game-sdk
# or
pnpm install @your-org/chess-game-sdk
```

## Quick Start

### Initialization

```typescript
import { Connection } from "@solana/web3.js";
import { ChessGameSDK } from "@your-org/chess-game-sdk";
import { AnchorWallet } from "@solana/wallet-adapter-react";

// Initialize connection to Solana network
const connection = new Connection("https://api.devnet.solana.com");

// Create SDK instance
const chessSDK = new ChessGameSDK(connection);

// Set wallet for signing transactions
// Note: You'll need to set the wallet using the private wallet property
// when creating transactions
```

### Creating a Game

```typescript
import { BN } from "@coral-xyz/anchor";

// Create a new chess game
const createGameParams = {
  entryFee: new BN(1_000_000), // 0.001 SOL in lamports
  timeControl: {
    initialTime: 600, // 10 minutes
    increment: 5, // 5 seconds per move
    moveTimeLimit: null, // No per-move limit
  },
  ratedGame: true,
  allowDrawOffers: true,
};

const createGameIx = await chessSDK.createGameIx(createGameParams);

// Build and send transaction
const transaction = new Transaction().add(createGameIx.instruction);
const signature = await wallet.sendTransaction(transaction, connection);

console.log(`Game created with ID: ${createGameIx.gameId}`);
console.log(`Transaction: ${signature}`);
```

### Joining a Game

```typescript
// Join an existing game
const joinGameParams = {
  gameId: 1,
};

const joinGameIx = await chessSDK.joinGameIx(joinGameParams);

const transaction = new Transaction().add(joinGameIx.instruction);
const signature = await wallet.sendTransaction(transaction, connection);

console.log(`Joined game ${joinGameParams.gameId}`);
```

### Making a Move

```typescript
// Make a move using algebraic notation
const makeMoveParams = {
  gameId: 1,
  fromSquare: "e2", // Can use notation like "e2"
  toSquare: "e4", // or square indices like 12
};

const makeMoveIx = await chessSDK.makeMoveIx(makeMoveParams);

const transaction = new Transaction().add(makeMoveIx.instruction);
const signature = await wallet.sendTransaction(transaction, connection);

console.log("Move made successfully");
```

### Getting Game Information

```typescript
// Get complete game information
const gameInfo = await chessSDK.getGameInfo(1);

if (gameInfo) {
  console.log("Game Status:", gameInfo.gameData.gameStatus);
  console.log("Current Turn:", gameInfo.gameData.currentTurn);
  console.log("Move Count:", gameInfo.gameData.moveCount);
  console.log("Entry Fee:", gameInfo.gameData.entryFee);
  console.log("Prize Pool:", gameInfo.escrowData.totalDeposited);
}

// Get current game state for chess engine
const gameState = await chessSDK.getGameState(1);

if (gameState) {
  console.log("Board Position:", gameState.board);
  console.log("In Check:", gameState.inCheck);
  console.log("Game Over:", gameState.gameOver);
}
```

### Getting Legal Moves

```typescript
// Get all legal moves for current position
const legalMoves = await chessSDK.getLegalMoves(1);

console.log(
  "Legal moves:",
  legalMoves.map((move) => move.notation)
);

// Get legal moves for a specific piece
const legalMovesFromE2 = await chessSDK.getLegalMoves(1, 12); // e2 square
console.log("Legal moves from e2:", legalMovesFromE2);
```

## Program Deployment

- **Devnet**: `Bj8b5ZJDNeAmoV8r9mmUnpcjfTEr29fk7gFCuC64r68M`
- **Mainnet**: Coming soon

## Error Handling

The SDK provides comprehensive error handling with custom error types:

```typescript
import {
  ChessGameError,
  TransactionError,
  InvalidMoveError,
  GameNotFoundError,
} from "@your-org/chess-game-sdk";

try {
  const moveIx = await chessSDK.makeMoveIx({
    gameId: 1,
    fromSquare: "e2",
    toSquare: "e5", // Invalid move
  });
} catch (error) {
  if (error instanceof InvalidMoveError) {
    console.log("Invalid move:", error.message);
  } else if (error instanceof GameNotFoundError) {
    console.log("Game not found:", error.message);
  } else {
    console.log("Unknown error:", error);
  }
}
```

## Chess Utilities

The SDK includes a comprehensive chess utility class:

```typescript
import { ChessUtils } from "@your-org/chess-game-sdk";

const utils = new ChessUtils();

// Convert square notation
const squareIndex = utils.squareToIndex("e4"); // Returns 28
const squareNotation = utils.indexToSquare(28); // Returns "e4"

// Get piece information
const piece = utils.getPieceAt(boardState, 28);
console.log(`Piece at e4: ${piece?.type} (${piece?.color})`);

// Display board in console
utils.displayBoard(boardState, "Current Position");
```

## Type Definitions

The SDK provides comprehensive TypeScript definitions:

```typescript
import type {
  GameAccountData,
  GameStatus,
  PlayerColor,
  PieceType,
  LegalMove,
  GameState,
  TimeControl,
} from "@your-org/chess-game-sdk";
```

## Constants

```typescript
import { CHESS_CONSTANTS, PIECE_SYMBOLS } from "@your-org/chess-game-sdk";

console.log("Board size:", CHESS_CONSTANTS.BOARD_SIZE);
console.log("Starting FEN:", CHESS_CONSTANTS.STARTING_FEN);
console.log("White king symbol:", PIECE_SYMBOLS.king.white);
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For support and questions:

- Create an issue on GitHub
- Join our Discord community
- Check the [documentation](./docs.md) for detailed API reference
