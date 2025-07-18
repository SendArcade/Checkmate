// import {
//   Connection,
//   PublicKey,
//   SystemProgram,
//   LAMPORTS_PER_SOL,
//   ComputeBudgetProgram,
//   Transaction,
//   sendAndConfirmTransaction,
//   AccountInfo,
// } from "@solana/web3.js";
// import { BN } from "@coral-xyz/anchor";
// import { AnchorWallet } from "@solana/wallet-adapter-react";

// import {
//   ChessGameSDK,
//   CreateGameParams,
//   MakeMoveParams,
//   GameFilter,
//   SdkResponse,
//   TransactionResult,
//   GameInfo,
//   GameAccountData,
//   ChessMove,
//   GameState,
//   LegalMove,
//   PlayerColor,
//   GameStatus,
//   PieceType,
//   ChessGameError,
//   GameNotFoundError,
//   GameResult,
//   ClaimWinningsParams,
//   OfferDrawParams,
//   RejectDrawParams,
//   AcceptDrawParams,
//   ForfeitParams,
//   CancelParams,
//   ChessUtils,
//   JoinGameParams,
//   getGameAccountPDA,
// } from "@checkmate/sdk";

// // Platform Config PDA: 84GjXSsKEob39wG6aVkzsH7EMoYNu4QY6W4g6CoJkzNj
// // IntegratorId CyHUEVsYUJwT74YBvHPZwhrFcxdGc56YSJoKmszFAgQL
// // integratorConfigPDA Bc8JYzzurqAkUkPWshMmjEmJQtsB5fk3J6xFkjfFBNLh

// export const INTEGRATOR_ID = new PublicKey(
//   "CyHUEVsYUJwT74YBvHPZwhrFcxdGc56YSJoKmszFAgQL"
// );

// export const TOKEN_MINT = new PublicKey(
//   "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU"
// );

// /**
//  * Enhanced Chess Game Client with improved error handling and transaction management
//  */
// export class ChessGameClient {
//   // private connection: Connection;
//   private sdk: ChessGameSDK;
//   private wallet: AnchorWallet;
//   private utils: ChessUtils;

//   constructor(wallet: AnchorWallet) {
//     this.wallet = wallet;
//     this.sdk = new ChessGameSDK(
//       process.env.NEXT_PUBLIC_RPC_URL!,
//       process.env.NEXT_PUBLIC_ER_RPC_URL!
//     );
//     this.utils = new ChessUtils();
//   }

//   /**
//    * Create a new chess game
//    */
//   async createGame(params: {
//     entryFee: number; // in SOL
//     timeControl?: any;
//     ratedGame?: boolean;
//     allowDrawOffers?: boolean;
//   }): Promise<SdkResponse<{ gameId: number; gameAccount: PublicKey }>> {
//     try {
//       if (params.entryFee < 0) {
//         throw new ChessGameError("Entry fee cannot be negative");
//       }

//       const createGameParams: CreateGameParams = {
//         creator: this.wallet.publicKey,
//         entryFee: new BN(params.entryFee * 10 ** 6),
//         integratorId: INTEGRATOR_ID,
//         tokenMint: TOKEN_MINT,
//         timeControl: params.timeControl || null,
//         ratedGame: params.ratedGame || false,
//         allowDrawOffers: params.allowDrawOffers !== false,
//       };

//       const { instruction, gameId, gameAccountAddress } =
//         await this.sdk.createGameIx(createGameParams);

//       console.log("Game account address:", gameAccountAddress.toBase58());

//       const transaction = new Transaction().add(instruction);
//       const signature = await this.sendTransaction(transaction);

//       return {
//         success: true,
//         data: { gameId, gameAccount: gameAccountAddress },
//         signature,
//       };
//     } catch (error) {
//       return this.handleError("Failed to create game", error);
//     }
//   }

//   /**
//    * Cancel a chess game
//    */
//   async cancelGame(gameId: number): Promise<SdkResponse<TransactionResult>> {
//     try {
//       const params: CancelParams = {
//         creator: this.wallet.publicKey,
//         gameId,
//         integratorId: INTEGRATOR_ID,
//         tokenMint: TOKEN_MINT,
//       };

//       const { instruction } = await this.sdk.cancelGameIx(params);
//       const transaction = new Transaction().add(instruction);
//       const signature = await this.sendTransaction(transaction);

//       return {
//         success: true,
//         data: { signature, confirmed: true },
//         signature,
//       };
//     } catch (error) {
//       return this.handleError("Failed to cancel game", error);
//     }
//   }

//   /**
//    * Join an existing game
//    */
//   async joinGame(gameId: number): Promise<SdkResponse<TransactionResult>> {
//     try {
//       const gameData = await this.sdk.getGameAccount(INTEGRATOR_ID, gameId);
//       if (!gameData) {
//         throw new GameNotFoundError(gameId);
//       }

//       if (gameData.gameStatus !== GameStatus.WaitingForPlayer) {
//         throw new ChessGameError("Game is not waiting for players");
//       }

//       if (gameData.playerBlack) {
//         throw new ChessGameError("Game is already full");
//       }

//       if (gameData.playerWhite.equals(this.wallet.publicKey)) {
//         throw new ChessGameError("Cannot join your own game");
//       }

//       const params: JoinGameParams = {
//         player: this.wallet.publicKey,
//         gameId,
//         integratorId: INTEGRATOR_ID,
//         tokenMint: TOKEN_MINT,
//       };

//       const { instruction } = await this.sdk.joinGameIx(params);
//       const transaction = new Transaction().add(instruction);
//       const signature = await this.sendTransaction(transaction);

//       return {
//         success: true,
//         data: { signature, confirmed: true },
//         signature,
//       };
//     } catch (error) {
//       console.error("Join game error:", error);
//       return this.handleError("Failed to join game", error);
//     }
//   }

//   /**
//    * Make a move in a chess game
//    */
//   async makeMove(params: {
//     gameId: number;
//     fromSquare: number | string;
//     toSquare: number | string;
//     promotionPiece?: PieceType;
//   }): Promise<SdkResponse<TransactionResult>> {
//     try {
//       const makeMoveParams: MakeMoveParams = {
//         player: this.wallet.publicKey,
//         gameId: params.gameId,
//         fromSquare: params.fromSquare,
//         toSquare: params.toSquare,
//         promotionPiece: params.promotionPiece,
//         integratorId: INTEGRATOR_ID,
//       };

//       const { instruction } = await this.sdk.makeMoveIx(makeMoveParams);

//       const transaction = new Transaction()
//         .add(
//           ComputeBudgetProgram.setComputeUnitLimit({
//             units: 500_000,
//           })
//         )
//         .add(
//           ComputeBudgetProgram.setComputeUnitPrice({
//             microLamports: 30,
//           })
//         )
//         .add(instruction);

//       const signature = await this.sendTransaction(transaction, true);

//       return {
//         success: true,
//         data: { signature, confirmed: true },
//         signature,
//       };
//     } catch (error) {
//       return this.handleError("Failed to make move", error);
//     }
//   }

//   /**
//    * Claim winnings from a completed game
//    */
//   async claimWinnings(gameId: number): Promise<SdkResponse<TransactionResult>> {
//     try {
//       const params: ClaimWinningsParams = {
//         player: this.wallet.publicKey,
//         gameId,
//         integratorId: INTEGRATOR_ID,
//         tokenMint: TOKEN_MINT,
//       };

//       const { instruction } = await this.sdk.claimWinningsIx(params);
//       const transaction = new Transaction().add(instruction);
//       const signature = await this.sendTransaction(transaction);

//       return {
//         success: true,
//         data: { signature, confirmed: true },
//         signature,
//       };
//     } catch (error) {
//       return this.handleError("Failed to claim winnings", error);
//     }
//   }

//   /**
//    * Offer a draw in a chess game
//    */
//   async offerDraw(gameId: number): Promise<SdkResponse<TransactionResult>> {
//     try {
//       const params: OfferDrawParams = {
//         player: this.wallet.publicKey,
//         gameId,
//         integratorId: INTEGRATOR_ID,
//       };

//       const { instruction } = await this.sdk.offerDrawIx(params);
//       const transaction = new Transaction().add(instruction);
//       const signature = await this.sendTransaction(transaction);

//       return {
//         success: true,
//         data: { signature, confirmed: true },
//         signature,
//       };
//     } catch (error) {
//       return this.handleError("Failed to offer draw", error);
//     }
//   }

//   /**
//    * Reject a draw offer in a chess game
//    */
//   async rejectDraw(gameId: number): Promise<SdkResponse<TransactionResult>> {
//     try {
//       const params: RejectDrawParams = {
//         player: this.wallet.publicKey,
//         gameId,
//         integratorId: INTEGRATOR_ID,
//       };

//       const { instruction } = await this.sdk.rejectDrawIx(params);
//       const transaction = new Transaction().add(instruction);
//       const signature = await this.sendTransaction(transaction);

//       return {
//         success: true,
//         data: { signature, confirmed: true },
//         signature,
//       };
//     } catch (error) {
//       return this.handleError("Failed to reject draw offer", error);
//     }
//   }

//   /**
//    * Accept a draw offer in a chess game
//    */
//   async acceptDraw(gameId: number): Promise<SdkResponse<TransactionResult>> {
//     try {
//       const params: AcceptDrawParams = {
//         player: this.wallet.publicKey,
//         gameId,
//         integratorId: INTEGRATOR_ID,
//       };

//       const { instruction } = await this.sdk.acceptDrawIx(params);
//       const transaction = new Transaction().add(instruction);
//       const signature = await this.sendTransaction(transaction);

//       return {
//         success: true,
//         data: { signature, confirmed: true },
//         signature,
//       };
//     } catch (error) {
//       return this.handleError("Failed to accept draw offer", error);
//     }
//   }

//   /**
//    * Forfeit a chess game
//    */
//   async forfeitGame(gameId: number): Promise<SdkResponse<TransactionResult>> {
//     try {
//       const params: ForfeitParams = {
//         player: this.wallet.publicKey,
//         gameId,
//         integratorId: INTEGRATOR_ID,
//       };

//       const { instruction } = await this.sdk.forfeitGameIx(params);
//       const transaction = new Transaction().add(instruction);
//       const signature = await this.sendTransaction(transaction, true);

//       return {
//         success: true,
//         data: { signature, confirmed: true },
//         signature,
//       };
//     } catch (error) {
//       return this.handleError("Failed to forfeit game", error);
//     }
//   }

//   /**
//    * Just for testing purposes, close a game (forfeit)
//    */
//   async closeGame(gameId: number) {}

//   // =============================================================================
//   // DATA FETCHING METHODS
//   // =============================================================================

//   /**
//    * Get game account data
//    */
//   async getGameAccount(
//     gameId: number,
//     er: boolean = false
//   ): Promise<GameAccountData | null> {
//     console.log("Fetching game account data for gameId:", gameId);
//     return this.sdk.getGameAccount(INTEGRATOR_ID, gameId, er);
//   }

//   /**
//    * Get complete game information
//    */
//   async getGameInfo(gameId: number): Promise<GameInfo | null> {
//     return this.sdk.getGameInfo(INTEGRATOR_ID, gameId);
//   }

//   async decodeGameAccount(
//     accountInfo: AccountInfo<Buffer>
//   ): Promise<GameAccountData | null> {
//     return this.sdk.decodeGameAccount(accountInfo);
//   }

//   /**
//    * Get games
//    */
//   async getGames(): Promise<GameAccountData[]> {
//     return this.sdk.getGames();
//   }

//   // =============================================================================
//   // CHESS UTILITIES
//   // =============================================================================

//   /**
//    * Get current game state for chess engine
//    */
//   // async getGameState(gameId: number): Promise<GameState | null> {
//   //   return this.sdk.getGameState(gameId);
//   // }

//   /**
//    * Get legal moves for current position
//    */
//   async getLegalMoves(gameId: number, square?: number): Promise<LegalMove[]> {
//     return this.sdk.getLegalMoves(INTEGRATOR_ID, gameId, square);
//   }

//   /**
//    * Display board in console (useful for debugging)
//    */
//   displayBoard(gameData: GameAccountData, title?: string): void {
//     this.utils.displayBoard(gameData.boardState, title);
//   }

//   // =============================================================================
//   // UTILITY FUNCTIONS
//   // =============================================================================

//   // /**
//   //  * Convert lamports to SOL
//   //  */
//   // lamportsToSol(lamports: number): number {
//   //   return lamports / LAMPORTS_PER_SOL;
//   // }

//   // /**
//   //  * Convert SOL to lamports
//   //  */
//   // solToLamports(sol: number): number {
//   //   return sol * LAMPORTS_PER_SOL;
//   // }

//   /**
//    * Send transaction with proper error handling
//    */
//   private async sendTransaction(
//     transaction: Transaction,
//     er: boolean = false
//   ): Promise<string> {
//     const normalConnection = new Connection(
//       process.env.NEXT_PUBLIC_RPC_URL!,
//       "confirmed"
//     );

//     const erConnection = new Connection(
//       process.env.NEXT_PUBLIC_ER_RPC_URL!,
//       "confirmed"
//     );

//     const connection = er ? erConnection : normalConnection;

//     const { blockhash } = await connection.getLatestBlockhash();
//     transaction.recentBlockhash = blockhash;
//     transaction.feePayer = this.wallet.publicKey;

//     const signedTransaction = await this.wallet.signTransaction(transaction);
//     const signature = await connection.sendRawTransaction(
//       signedTransaction.serialize()
//     );

//     await connection.confirmTransaction(signature, "confirmed");
//     return signature;
//   }

//   /**
//    * Check if game matches filter criteria
//    */
//   private matchesFilter(
//     gameData: GameAccountData,
//     filter: GameFilter
//   ): boolean {
//     if (filter.status && gameData.gameStatus !== filter.status) return false;
//     if (
//       filter.player &&
//       !gameData.playerWhite.equals(filter.player) &&
//       (!gameData.playerBlack || !gameData.playerBlack.equals(filter.player))
//     )
//       return false;
//     if (filter.minEntryFee && gameData.entryFee < filter.minEntryFee)
//       return false;
//     if (filter.maxEntryFee && gameData.entryFee > filter.maxEntryFee)
//       return false;
//     if (filter.ratedOnly && !gameData.ratedGame) return false;

//     return true;
//   }

//   /**
//    * Handle errors consistently
//    */
//   private handleError(message: string, error: any): SdkResponse<never> {
//     console.error(message, error);

//     let errorMessage = message;
//     if (error instanceof ChessGameError) {
//       errorMessage = error.message;
//     } else if (error.message) {
//       errorMessage = `${message}: ${error.message}`;
//     }

//     return {
//       success: false,
//       error: errorMessage,
//     };
//   }
// }
