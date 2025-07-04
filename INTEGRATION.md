# Chess Game SDK: Integration Guide

This guide explains **how to integrate the Solana Chess Game SDK** into your own game client or dApp — from installing the SDK to creating games, joining, making moves, and handling results.

---

## 1. Install the SDK

Install the SDK package in your TypeScript / JavaScript project:

```bash
npm install @your-org/chess-game-sdk
```

Or with Yarn:

```bash
yarn add @your-org/chess-game-sdk
```

---

## 2. Import and Initialize

Import the SDK and create an instance:

```typescript
import { ChessGameSDK } from "@your-org/chess-game-sdk";
import { Connection, Keypair } from "@solana/web3.js";

const connection = new Connection("https://api.mainnet-beta.solana.com");
const wallet = Keypair.generate(); // Use your wallet adapter here

const chessSDK = new ChessGameSDK(connection, wallet);
```

✅ **Tip:** In production, integrate with your Solana wallet (e.g., Phantom, Backpack, Solflare).

---

## 3. Initialize the Program (Admin Only)

The **admin** must run this once to set up the program’s global registry:

```typescript
const { instruction, gameRegistryAddress } =
  await chessSDK.initializeProgramIx();
const transaction = new Transaction().add(instruction);
await wallet.sendTransaction(transaction, connection);

console.log(`Registry created at: ${gameRegistryAddress.toBase58()}`);
```

> **Note:** Only run this ONCE per program deployment.

---

## 4. Create a New Game

Any player can create a new game:

```typescript
const createParams = {
  entryFee: new BN(1_000_000), // 0.001 SOL
  timeControl: {
    initialTime: 600, // 10 minutes
    increment: 5, // 5 seconds increment
    moveTimeLimit: null,
  },
  ratedGame: true,
  allowDrawOffers: true,
};

const { instruction, gameId } = await chessSDK.createGameIx(createParams);
const tx = new Transaction().add(instruction);
await wallet.sendTransaction(tx, connection);

console.log(`Game created with ID: ${gameId}`);
```

---

## 5. Join an Existing Game

Players join open games by ID:

```typescript
const { instruction } = await chessSDK.joinGameIx({ gameId: 1 });
const tx = new Transaction().add(instruction);
await wallet.sendTransaction(tx, connection);

console.log("Joined game as black player");
```

---

## 6. Make a Move

Your client should handle player turns.
Example: Move pawn from e2 to e4

```typescript
const { instruction } = await chessSDK.makeMoveIx({
  gameId: 1,
  fromSquare: "e2",
  toSquare: "e4",
});

const tx = new Transaction().add(instruction);
await wallet.sendTransaction(tx, connection);
```

---

## 7. Claim Winnings

When a game ends, the winner (or both, if drawn) can claim the prize pool:

```typescript
const { instruction } = await chessSDK.claimWinningsIx({ gameId: 1 });

const tx = new Transaction().add(instruction);
await wallet.sendTransaction(tx, connection);

console.log("Winnings claimed!");
```

---

## 8. Draw Offers & Forfeits

- **Offer Draw:**

```typescript
await chessSDK.offerDrawIx({ gameId: 1 });
```

- **Accept Draw:**

```typescript
await chessSDK.acceptDrawIx({ gameId: 1 });
```

- **Reject Draw:**

```typescript
await chessSDK.rejectDrawIx({ gameId: 1 });
```

- **Forfeit Game:**

```typescript
await chessSDK.forfeitGameIx({ gameId: 1 });
```

---

## 9. Get Game State & Display

Fetch state to show the board:

```typescript
const state = await chessSDK.getGameState(1);

console.log("Board:", state.board);
console.log("Turn:", state.currentTurn);
```

Combine this with your frontend chess engine to render the current position.

Here’s a corrected and clearer version in English:

---

## 10. Magicblock Note

- For a smooth gaming experience, our program integrates with [Magicblock’s Ephemeral Rollup](https://docs.magicblock.gg/pages/get-started/introduction/ephemeral-rollup). When the second player joins the game, we call and execute the `joinGameIx` instruction. After that, the game status changes to **InProgress**, and the `GameAccount` is delegated to the Ephemeral Rollup environment. To read data from the `GameAccount`, you need to switch your RPC to the Ephemeral Rollup RPC.
- When the game finishes (for example, when one player achieves checkmate or a draw offer is accepted), the game status changes to **Finished**. The `GameAccount` will then be committed and undelegated back to Solana. To read `GameAccount` data at this point, you can use the standard RPC.
- Integrators should always check the game status to determine whether the `GameAccount` is in the Ephemeral Rollup environment or not, in order to choose the correct RPC endpoint for reading data.

---

## 11. Validate Legal Moves (Optional)

To show possible moves for a selected piece:

```typescript
const moves = await chessSDK.getLegalMoves(1, 12); // e2 square index
console.log(
  "Legal moves:",
  moves.map((m) => m.notation)
);
```

---

## 12. Use Utilities

Use built-in `ChessUtils` for parsing or FEN handling:

```typescript
import { ChessUtils } from "@your-org/chess-game-sdk";

const utils = new ChessUtils();
const index = utils.squareToIndex("e4"); // 28
const notation = utils.indexToSquare(28); // "e4"
```

---

## 13. Handle Errors

Wrap calls in try/catch:

```typescript
try {
  await chessSDK.makeMoveIx({ ... });
} catch (error) {
  console.error(error);
}
```
