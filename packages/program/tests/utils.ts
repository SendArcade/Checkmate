// import * as anchor from "@coral-xyz/anchor";
// import { Program } from "@coral-xyz/anchor";
// import { PublicKey, Keypair, Transaction } from "@solana/web3.js";
// import { Chess } from "../target/types/chess";
// import {
//   getAssociatedTokenAddressSync,
//   createAssociatedTokenAccountIdempotentInstruction,
//   createMintToInstruction,
//   TOKEN_PROGRAM_ID,
// } from "@solana/spl-token";

// export interface GameAccounts {
//   gameRegistry: PublicKey;
//   gameAccount: PublicKey;
//   gameEscrow: PublicKey;
//   moveHistory: PublicKey;
// }

// export interface TestGameData {
//   gameId: number;
//   entryFee: number;
//   timeControl: TimeControl | null;
//   ratedGame: boolean;
//   allowDrawOffers: boolean;
//   autoAcceptDraws: boolean;
// }

// export interface TimeControl {
//   initialTime: number;
//   increment: number;
//   moveTimeLimit: number | null;
// }

// export class ChessTestUtils {
//   constructor(
//     public program: Program<Chess>,
//     public provider: anchor.AnchorProvider
//   ) {}

//   /**
//    * Generate a new keypair for testing
//    */
//   static generateKeypair(): Keypair {
//     return Keypair.generate();
//   }

//   /**
//    * Airdrop SOL to a keypair for testing
//    */
//   async airdropSol(keypair: Keypair, amount: number = 10): Promise<void> {
//     const signature = await this.provider.connection.requestAirdrop(
//       keypair.publicKey,
//       amount * anchor.web3.LAMPORTS_PER_SOL
//     );

//     await this.provider.connection.confirmTransaction(signature);
//   }

//   /**
//    * Get the PDA for the platform config
//    */
//   getPlatformConfigPDA(): [PublicKey, number] {
//     return PublicKey.findProgramAddressSync(
//       [Buffer.from("platform_config")],
//       this.program.programId
//     );
//   }

//   /**
//    * Get the PDA for the game authority
//    */
//   getGameAuthorityPDA(): [PublicKey, number] {
//     return PublicKey.findProgramAddressSync(
//       [Buffer.from("game_authority")],
//       this.program.programId
//     );
//   }

//   /**
//    * Get the PDA for the integrator config
//    */
//   getIntegratorConfigPDA(integratorId: PublicKey): [PublicKey, number] {
//     return PublicKey.findProgramAddressSync(
//       [Buffer.from("integrator"), integratorId.toBuffer()],
//       this.program.programId
//     );
//   }

//   /**
//    * Get the PDA for a specific game
//    */
//   getGameAccountPDA(
//     integrator: PublicKey,
//     gameId: number
//   ): [PublicKey, number] {
//     return PublicKey.findProgramAddressSync(
//       [
//         anchor.utils.bytes.utf8.encode("chess_game"),
//         integrator.toBuffer(),
//         new anchor.BN(gameId).toArrayLike(Buffer, "le", 8),
//       ],
//       this.program.programId
//     );
//   }

//   /**
//    * Get the PDA for game token vault
//    */
//   getGameTokenVault(
//     mint: PublicKey,
//     gameAccount: PublicKey
//   ): [PublicKey, number] {
//     return PublicKey.findProgramAddressSync(
//       [Buffer.from("token_vault"), mint.toBuffer(), gameAccount.toBuffer()],
//       this.program.programId
//     );
//   }

//   /**
//    * Get the PDA for move history
//    */
//   getMoveHistoryPDA(gameAccount: PublicKey): [PublicKey, number] {
//     return PublicKey.findProgramAddressSync(
//       [Buffer.from("move_history"), gameAccount.toBuffer()],
//       this.program.programId
//     );
//   }

//   /**
//    * Get the PDA for player profile
//    */
//   getPlayerProfilePDA(player: PublicKey): [PublicKey, number] {
//     return PublicKey.findProgramAddressSync(
//       [Buffer.from("player_profile"), player.toBuffer()],
//       this.program.programId
//     );
//   }

//   /**
//    * Get account balance in SOL
//    */
//   async getAccountBalance(publicKey: PublicKey): Promise<number> {
//     const balance = await this.provider.connection.getBalance(publicKey);
//     return balance / anchor.web3.LAMPORTS_PER_SOL;
//   }

//   /**
//    * Get account balance in lamports
//    */
//   async getAccountBalanceLamports(publicKey: PublicKey): Promise<number> {
//     return await this.provider.connection.getBalance(publicKey);
//   }

//   /**
//    * Check if account exists
//    */
//   async accountExists(publicKey: PublicKey): Promise<boolean> {
//     try {
//       const accountInfo = await this.provider.connection.getAccountInfo(
//         publicKey
//       );
//       return accountInfo !== null;
//     } catch {
//       return false;
//     }
//   }

//   /**
//    * Fetch platform config account data
//    */
//   async fetchPlatformConfigAccount(platformConfig: PublicKey) {
//     return await this.program.account.platformConfig.fetch(platformConfig);
//   }

//   /**
//    * Fetch integrator config account data
//    */
//   async fetchIntegratorConfigAccount(integratorConfig: PublicKey) {
//     return await this.program.account.integratorConfig.fetch(integratorConfig);
//   }

//   /**
//    * Fetch game account data
//    */
//   async fetchGameAccount(gameAccount: PublicKey) {
//     return await this.program.account.gameAccount.fetch(gameAccount);
//   }

//   /**
//    * Fetch move history data
//    */
//   async fetchMoveHistory(moveHistory: PublicKey) {
//     return await this.program.account.moveHistory.fetch(moveHistory);
//   }

//   /**
//    * Create default test game data
//    */
//   static createTestGameData(
//     overrides: Partial<TestGameData> = {}
//   ): TestGameData {
//     return {
//       gameId: 1,
//       entryFee: 100 * 10 ** 6, // 100 USDC
//       timeControl: {
//         initialTime: 600, // 10 minutes
//         increment: 5, // 5 seconds
//         moveTimeLimit: null,
//       },
//       ratedGame: true,
//       allowDrawOffers: true,
//       autoAcceptDraws: false,
//       ...overrides,
//     };
//   }

//   /**
//    * Create a free game (no entry fee)
//    */
//   static createFreeGameData(
//     overrides: Partial<TestGameData> = {}
//   ): TestGameData {
//     return this.createTestGameData({
//       entryFee: 0,
//       ratedGame: false,
//       ...overrides,
//     });
//   }

//   /**
//    * Convert chess square notation to index (e.g., "e4" -> 28)
//    */
//   static squareToIndex(square: string): number {
//     if (square.length !== 2) {
//       throw new Error("Invalid square notation");
//     }

//     const file = square.charCodeAt(0) - "a".charCodeAt(0);
//     const rank = parseInt(square[1]) - 1;

//     if (file < 0 || file > 7 || rank < 0 || rank > 7) {
//       throw new Error("Invalid square notation");
//     }

//     return rank * 8 + file;
//   }

//   /**
//    * Convert index to chess square notation (e.g., 28 -> "e4")
//    */
//   static indexToSquare(index: number): string {
//     if (index < 0 || index > 63) {
//       throw new Error("Invalid square index");
//     }

//     const file = String.fromCharCode("a".charCodeAt(0) + (index % 8));
//     const rank = Math.floor(index / 8) + 1;

//     return `${file}${rank}`;
//   }

//   /**
//    * Sleep for testing purposes
//    */
//   static async sleep(ms: number): Promise<void> {
//     return new Promise((resolve) => setTimeout(resolve, ms));
//   }

//   /**
//    * Assert that two public keys are equal
//    */
//   static assertPublicKeysEqual(
//     actual: PublicKey,
//     expected: PublicKey,
//     message?: string
//   ): void {
//     if (!actual.equals(expected)) {
//       throw new Error(
//         message ||
//           `Expected ${expected.toString()}, but got ${actual.toString()}`
//       );
//     }
//   }

//   /**
//    * Assert that a number is approximately equal (for handling precision issues)
//    */
//   static assertApproximatelyEqual(
//     actual: number,
//     expected: number,
//     tolerance: number = 0.01,
//     message?: string
//   ): void {
//     const diff = Math.abs(actual - expected);
//     if (diff > tolerance) {
//       throw new Error(
//         message ||
//           `Expected approximately ${expected}, but got ${actual} (diff: ${diff})`
//       );
//     }
//   }

//   /**
//    * Create test moves for a simple game
//    */
//   static getTestMoves(): Array<{
//     from: string;
//     to: string;
//     promotion?: string;
//   }> {
//     return [
//       { from: "e2", to: "e4" }, // White pawn
//       { from: "e7", to: "e5" }, // Black pawn
//       { from: "g1", to: "f3" }, // White knight
//       { from: "b8", to: "c6" }, // Black knight
//       { from: "f1", to: "b5" }, // White bishop
//       { from: "a7", to: "a6" }, // Black pawn
//     ];
//   }

//   /**
//    * Get initial chess board state as expected by the program
//    */
//   static getInitialBoardState(): number[] {
//     return [
//       0x14,
//       0x12,
//       0x13,
//       0x15,
//       0x16,
//       0x13,
//       0x12,
//       0x14, // White back rank
//       0x11,
//       0x11,
//       0x11,
//       0x11,
//       0x11,
//       0x11,
//       0x11,
//       0x11, // White pawns
//       0x00,
//       0x00,
//       0x00,
//       0x00,
//       0x00,
//       0x00,
//       0x00,
//       0x00, // Empty
//       0x00,
//       0x00,
//       0x00,
//       0x00,
//       0x00,
//       0x00,
//       0x00,
//       0x00, // Empty
//       0x00,
//       0x00,
//       0x00,
//       0x00,
//       0x00,
//       0x00,
//       0x00,
//       0x00, // Empty
//       0x00,
//       0x00,
//       0x00,
//       0x00,
//       0x00,
//       0x00,
//       0x00,
//       0x00, // Empty
//       0x21,
//       0x21,
//       0x21,
//       0x21,
//       0x21,
//       0x21,
//       0x21,
//       0x21, // Black pawns
//       0x24,
//       0x22,
//       0x23,
//       0x25,
//       0x26,
//       0x23,
//       0x22,
//       0x24, // Black back rank
//     ];
//   }

//   /**
//    * Validate that the board state matches expected initial position
//    */
//   static validateInitialBoard(boardState: number[]): boolean {
//     const expected = this.getInitialBoardState();
//     if (boardState.length !== expected.length) {
//       return false;
//     }

//     for (let i = 0; i < boardState.length; i++) {
//       if (boardState[i] !== expected[i]) {
//         return false;
//       }
//     }

//     return true;
//   }

//   /**
//    * Convert piece byte to Unicode chess symbol
//    */
//   static getPieceSymbol(pieceByte: number): string {
//     if (pieceByte === 0) return "·"; // Empty square

//     const pieceType = pieceByte & 0x0f;
//     const isWhite = (pieceByte & 0x10) !== 0;

//     const whiteSymbols = {
//       1: "♙", // Pawn
//       2: "♘", // Knight
//       3: "♗", // Bishop
//       4: "♖", // Rook
//       5: "♕", // Queen
//       6: "♔", // King
//     };

//     const blackSymbols = {
//       1: "♟", // Pawn
//       2: "♞", // Knight
//       3: "♝", // Bishop
//       4: "♜", // Rook
//       5: "♛", // Queen
//       6: "♚", // King
//     };

//     const symbols = isWhite ? whiteSymbols : blackSymbols;
//     return symbols[pieceType] || "?";
//   }

//   /**
//    * Display chess board in a readable format
//    */
//   static displayBoard(boardState: number[], title?: string): void {
//     if (title) {
//       console.log(`\n${title}`);
//     }

//     console.log("  ┌─────────────────────────────────┐");

//     // Display ranks 8 to 1 (from top to bottom)
//     for (let rank = 7; rank >= 0; rank--) {
//       let rankDisplay = `${rank + 1} │ `;

//       for (let file = 0; file < 8; file++) {
//         const square = rank * 8 + file;
//         const piece = this.getPieceSymbol(boardState[square]);
//         rankDisplay += `${piece} `;

//         // Add vertical separator between files
//         if (file < 7) {
//           rankDisplay += " ";
//         }
//       }

//       rankDisplay += "│";
//       console.log(rankDisplay);
//     }

//     console.log("  └─────────────────────────────────┘");
//     console.log("    a  b  c  d  e  f  g  h");
//   }

//   /**
//    * Display a move in a formatted way
//    */
//   static displayMove(
//     moveNumber: number,
//     player: "White" | "Black",
//     from: string,
//     to: string,
//     piece: string,
//     captured?: string
//   ): void {
//     const captureText = captured ? ` (captures ${captured})` : "";
//     console.log(
//       `\n🎯 Move ${moveNumber}: ${player} ${piece} ${from} → ${to}${captureText}`
//     );
//   }

//   /**
//    * Get piece name from piece byte
//    */
//   static getPieceName(pieceByte: number): string {
//     if (pieceByte === 0) return "empty";

//     const pieceType = pieceByte & 0x0f;
//     const isWhite = (pieceByte & 0x10) !== 0;
//     const color = isWhite ? "white" : "black";

//     const names = {
//       1: "pawn",
//       2: "knight",
//       3: "bishop",
//       4: "rook",
//       5: "queen",
//       6: "king",
//     };

//     return `${color} ${names[pieceType] || "unknown"}`;
//   }

//   /**
//    * Compare two board states and highlight differences
//    */
//   static compareBoardStates(beforeBoard: number[], afterBoard: number[]): void {
//     console.log("\n📊 Board Changes:");

//     let changesFound = false;

//     for (let i = 0; i < 64; i++) {
//       if (beforeBoard[i] !== afterBoard[i]) {
//         const square = this.indexToSquare(i);
//         const beforePiece = this.getPieceName(beforeBoard[i]);
//         const afterPiece = this.getPieceName(afterBoard[i]);

//         console.log(`   ${square}: ${beforePiece} → ${afterPiece}`);
//         changesFound = true;
//       }
//     }

//     if (!changesFound) {
//       console.log("   No changes detected");
//     }
//   }

//   /**
//    * Get token account balance
//    */
//   async getTokenAccountBalance(tokenAccount: PublicKey): Promise<number> {
//     const balance = await this.provider.connection.getTokenAccountBalance(
//       tokenAccount
//     );
//     return parseInt(balance.value.amount);
//   }

//   /**
//    * Helper to setup player with tokens
//    */
//   async setupPlayerWithTokens(
//     mint: PublicKey,
//     player: Keypair,
//     amount: number = 1_000_000_000
//   ): Promise<PublicKey> {
//     await this.airdropSol(player, 10);

//     const playerTokenAccount = getAssociatedTokenAddressSync(
//       mint,
//       player.publicKey,
//       false,
//       TOKEN_PROGRAM_ID
//     );

//     const tx = new Transaction().add(
//       createAssociatedTokenAccountIdempotentInstruction(
//         this.provider.publicKey,
//         playerTokenAccount,
//         player.publicKey,
//         mint,
//         TOKEN_PROGRAM_ID
//       ),
//       createMintToInstruction(
//         mint,
//         playerTokenAccount,
//         this.provider.publicKey,
//         amount,
//         [],
//         TOKEN_PROGRAM_ID
//       )
//     );

//     await this.provider.sendAndConfirm(tx);
//     return playerTokenAccount;
//   }

//   /**
//    * Create a game with all necessary accounts
//    */
//   async createTestGame(
//     integratorId: PublicKey,
//     creator: Keypair,
//     tokenMint: PublicKey,
//     entryFee: number,
//     gameOptions?: {
//       timeControl?: any;
//       ratedGame?: boolean;
//       allowDrawOffers?: boolean;
//     }
//   ): Promise<{
//     integratorConfig: PublicKey;
//     gameAccount: PublicKey;
//     tokenVault: PublicKey;
//     moveHistory: PublicKey;
//     gameId: number;
//   }> {
//     const options = {
//       timeControl: null,
//       ratedGame: false,
//       allowDrawOffers: true,
//       ...gameOptions,
//     };

//     const [integratorConfigPDA] = this.getIntegratorConfigPDA(integratorId);
//     const config = await this.fetchIntegratorConfigAccount(integratorConfigPDA);
//     const gameId = config.nextGameId.toNumber();

//     const [gameAccountPDA] = this.getGameAccountPDA(config.integrator, gameId);

//     const [tokenVaultPDA] = this.getGameTokenVault(tokenMint, gameAccountPDA);

//     const [moveHistoryPDA] = this.getMoveHistoryPDA(gameAccountPDA);

//     const [gameAuthorityPDA] = this.getGameAuthorityPDA();

//     const creatorTokenAccount = getAssociatedTokenAddressSync(
//       tokenMint,
//       creator.publicKey,
//       false,
//       TOKEN_PROGRAM_ID
//     );

//     // Create the game
//     await this.program.methods
//       .createGame(
//         new anchor.BN(entryFee),
//         options.timeControl,
//         options.ratedGame,
//         options.allowDrawOffers
//       )
//       .accountsPartial({
//         creator: creator.publicKey,
//         integratorConfig: integratorConfigPDA,
//         gameAuthority: gameAuthorityPDA,
//         gameAccount: gameAccountPDA,
//         tokenMint: tokenMint,
//         creatorTokenAccount: creatorTokenAccount,
//         tokenVault: tokenVaultPDA,
//         moveHistory: moveHistoryPDA,
//         tokenProgram: TOKEN_PROGRAM_ID,
//         associatedTokenProgram: anchor.utils.token.ASSOCIATED_PROGRAM_ID,
//         systemProgram: anchor.web3.SystemProgram.programId,
//       })
//       .signers([creator])
//       .rpc();

//     return {
//       integratorConfig: integratorConfigPDA,
//       gameAccount: gameAccountPDA,
//       tokenVault: tokenVaultPDA,
//       moveHistory: moveHistoryPDA,
//       gameId,
//     };
//   }
// }
