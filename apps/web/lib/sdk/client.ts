// // client.ts
// import {
//   Connection,
//   PublicKey,
//   SystemProgram,
//   LAMPORTS_PER_SOL,
//   AccountInfo,
//   ComputeBudgetProgram,
// } from "@solana/web3.js";
// import { Program, AnchorProvider, BN } from "@coral-xyz/anchor";
// import {
//   CreateGameParams,
//   MakeMoveParams,
//   GameFilter,
//   SdkResponse,
//   TransactionResult,
//   GameInfo,
//   GameAccountData,
//   GameEscrowData,
//   PlayerProfileData,
//   MoveHistoryData,
//   GameRegistryData,
//   ChessMove,
//   GameState,
//   LegalMove,
//   PlayerColor,
//   GameStatus,
//   PieceType,
//   CHESS_CONSTANTS,
//   //   RPC_ENDPOINTS,
//   ChessGameError,
//   GameNotFoundError,
//   // InsufficientFundsError,
//   GameResult,
//   ClaimWinningsParams,
//   OfferDrawParams,
//   RejectDrawParams,
//   AcceptDrawParams,
//   ForfeitParams,
//   CancelParams,
// } from "./types";
// import { ChessUtils } from "./utils";
// import { Chess } from "./idl/chess";
// import chessIdl from "./idl/chess.json";
// import { AnchorWallet } from "@solana/wallet-adapter-react";

// export class ChessGameSDK {
//   private connection: Connection;
//   private program: Program<Chess>;
//   private provider: AnchorProvider;
//   private wallet: AnchorWallet;
//   private utils: ChessUtils;

//   constructor(wallet: AnchorWallet) {
//     this.connection = new Connection(
//       process.env.NEXT_PUBLIC_ER_RPC_URL!,
//       "confirmed"
//     );

//     this.wallet = wallet;

//     this.provider = new AnchorProvider(this.connection, wallet, {
//       commitment: "confirmed",
//       preflightCommitment: "confirmed",
//     });

//     this.program = new Program(chessIdl, this.provider);

//     this.utils = new ChessUtils();
//   }

//   /**
//    * Get program for specified endpoint
//    */
//   private getProgram(er: boolean = false): Program<Chess> {
//     const connection = new Connection(
//       er
//         ? process.env.NEXT_PUBLIC_ER_RPC_URL!
//         : process.env.NEXT_PUBLIC_RPC_URL!,
//       "confirmed"
//     );

//     const provider = new AnchorProvider(connection, this.wallet, {
//       commitment: "confirmed",
//       preflightCommitment: "confirmed",
//     });

//     return new Program(chessIdl, provider);
//   }

//   /**
//    * Initialize the chess game program (admin only)
//    */
//   async initializeProgram(
//     er?: boolean
//   ): Promise<SdkResponse<TransactionResult>> {
//     try {
//       const [gameRegistryPDA] = this.getGameRegistryPDA();

//       const tx = await this.getProgram(er)
//         .methods.initialize()
//         .accountsPartial({
//           authority: this.wallet.publicKey,
//           gameRegistry: gameRegistryPDA,
//           systemProgram: SystemProgram.programId,
//         })
//         .rpc();

//       return {
//         success: true,
//         data: { signature: tx, confirmed: true },
//         signature: tx,
//       };
//     } catch (error) {
//       return this.handleError("Failed to initialize program", error);
//     }
//   }

//   /**
//    * Create a new chess game
//    */
//   async createGame(
//     params: CreateGameParams,
//     er?: boolean
//   ): Promise<SdkResponse<{ gameId: number; gameAccount: PublicKey }>> {
//     try {
//       console.log("params", params);
//       if (params.entryFee < 0) {
//         throw new ChessGameError("Entry fee cannot be negative");
//       }

//       if (params.entryFee > 0) {
//         // const balance = await this.connection.getBalance(this.wallet.publicKey);
//         // if (this.lamportsToSol(balance) <= params.entryFee) {
//         //   throw new InsufficientFundsError(params.entryFee, balance);
//         // }
//       }

//       const registry = await this.getGameRegistry();
//       const gameId = registry.nextGameId;

//       const [gameRegistryPDA] = this.getGameRegistryPDA();
//       const [gameAccountPDA] = this.getGameAccountPDA(gameId);
//       const [gameEscrowPDA] = this.getGameEscrowPDA(gameAccountPDA);
//       const [moveHistoryPDA] = this.getMoveHistoryPDA(gameAccountPDA);

//       console.log("gameAccountPDA", gameAccountPDA.toBase58());
//       console.log("gameEscrowPDA", gameEscrowPDA.toBase58());
//       console.log("moveHistoryPDA", moveHistoryPDA.toBase58());

//       const tx = await this.getProgram(er)
//         .methods.createGame(
//           new BN(params.entryFee * LAMPORTS_PER_SOL),
//           params.timeControl || null,
//           params.ratedGame || false,
//           params.allowDrawOffers !== false
//         )
//         .accountsPartial({
//           creator: this.wallet.publicKey,
//           gameRegistry: gameRegistryPDA,
//           gameAccount: gameAccountPDA,
//           gameEscrow: gameEscrowPDA,
//           moveHistory: moveHistoryPDA,
//           systemProgram: SystemProgram.programId,
//         })
//         .rpc();

//       return {
//         success: true,
//         data: { gameId, gameAccount: gameAccountPDA },
//         signature: tx,
//       };
//     } catch (error) {
//       return this.handleError("Failed to create game", error);
//     }
//   }

//   /**
//    * Cancel a chess game
//    */
//   async cancelGame(
//     params: CancelParams
//   ): Promise<SdkResponse<TransactionResult>> {
//     try {
//       const [gameAccountPDA] = this.getGameAccountPDA(params.gameId);

//       const tx = await this.getProgram()
//         .methods.cancelGame()
//         .accountsPartial({
//           creator: this.wallet.publicKey,
//           gameAccount: gameAccountPDA,
//         })
//         .rpc();

//       return {
//         success: true,
//         data: { signature: tx, confirmed: true },
//         signature: tx,
//       };
//     } catch (error) {
//       return this.handleError("Failed to cancel game", error);
//     }
//   }

//   /**
//    * Join an existing game
//    */
//   async joinGame(
//     gameId: number,
//     er?: boolean
//   ): Promise<SdkResponse<TransactionResult>> {
//     try {
//       const [gameRegistryPDA] = this.getGameRegistryPDA();
//       const [gameAccountPDA] = this.getGameAccountPDA(gameId);
//       const [gameEscrowPDA] = this.getGameEscrowPDA(gameAccountPDA);
//       const [moveHistoryPDA] = this.getMoveHistoryPDA(gameAccountPDA);

//       // Validate game exists and can be joined
//       const gameData = await this.getGameAccount(gameId);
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

//       // // Check balance for entry fee
//       // if (gameData.entryFee > 0) {
//       //   const balance = await this.connection.getBalance(this.wallet.publicKey);
//       //   if (balance < gameData.entryFee) {
//       //     throw new InsufficientFundsError(gameData.entryFee, balance);
//       //   }
//       // }

//       const tx = await this.getProgram(er)
//         .methods.joinGame()
//         .accountsPartial({
//           joiner: this.wallet.publicKey,
//           gameRegistry: gameRegistryPDA,
//           gameAccount: gameAccountPDA,
//           gameEscrow: gameEscrowPDA,
//           moveHistory: moveHistoryPDA,
//           systemProgram: SystemProgram.programId,
//         })
//         .rpc();

//       return {
//         success: true,
//         data: { signature: tx, confirmed: true },
//         signature: tx,
//       };
//     } catch (error) {
//       console.error("Join game error:", error);
//       return this.handleError("Failed to join game", error);
//     }
//   }

//   /**
//    * Make a move in a chess game
//    */
//   async makeMove(
//     params: MakeMoveParams,
//     er?: boolean
//   ): Promise<SdkResponse<TransactionResult>> {
//     try {
//       const [gameAccountPDA] = this.getGameAccountPDA(params.gameId);
//       const [moveHistoryPDA] = this.getMoveHistoryPDA(gameAccountPDA);

//       // Convert square notation to indices if needed
//       const fromSquare =
//         typeof params.fromSquare === "string"
//           ? this.utils.squareToIndex(params.fromSquare)
//           : params.fromSquare;

//       const toSquare =
//         typeof params.toSquare === "string"
//           ? this.utils.squareToIndex(params.toSquare)
//           : params.toSquare;

//       // Validate move
//       // const gameData = await this.getGameAccount(params.gameId);
//       // if (!gameData) {
//       //   throw new GameNotFoundError(params.gameId);
//       // }

//       // if (gameData.gameStatus !== GameStatus.InProgress) {
//       //   throw new ChessGameError("Game is not in progress");
//       // }

//       // // Check if it's player's turn
//       // const isPlayerWhite = gameData.playerWhite.equals(this.wallet.publicKey);
//       // const isPlayerBlack = gameData.playerBlack?.equals(this.wallet.publicKey);

//       // if (!isPlayerWhite && !isPlayerBlack) {
//       //   throw new ChessGameError("You are not a player in this game");
//       // }

//       // const currentPlayerColor = isPlayerWhite
//       //   ? PlayerColor.White
//       //   : PlayerColor.Black;
//       // if (gameData.currentTurn !== currentPlayerColor) {
//       //   throw new ChessGameError("It's not your turn");
//       // }

//       // // Validate chess move
//       // const isValidMove = this.utils.isValidMove(
//       //   gameData.boardState,
//       //   fromSquare,
//       //   toSquare,
//       //   currentPlayerColor,
//       //   gameData.castlingRights,
//       //   gameData.enPassantSquare
//       // );

//       // if (!isValidMove) {
//       //   throw new InvalidMoveError(
//       //     this.utils.indexToSquare(fromSquare),
//       //     this.utils.indexToSquare(toSquare),
//       //     "Invalid chess move"
//       //   );
//       // }

//       const tx = await this.getProgram(er)
//         .methods.makeMove(
//           fromSquare,
//           toSquare,
//           null // params.promotionPiece ? { [params.promotionPiece]: {} } : null
//         )
//         .accountsPartial({
//           player: this.wallet.publicKey,
//           gameAccount: gameAccountPDA,
//           moveHistory: moveHistoryPDA,
//         })
//         .preInstructions([
//           ComputeBudgetProgram.setComputeUnitLimit({
//             units: 500_000,
//           }),
//           ComputeBudgetProgram.setComputeUnitPrice({
//             microLamports: 30,
//           }),
//         ])
//         .rpc();

//       return {
//         success: true,
//         data: { signature: tx, confirmed: true },
//         signature: tx,
//       };
//     } catch (error) {
//       return this.handleError("Failed to make move", error);
//     }
//   }

//   /**
//    * Make a move in a chess game
//    */
//   async claimWinnings(
//     params: ClaimWinningsParams
//   ): Promise<SdkResponse<TransactionResult>> {
//     try {
//       const [gameRegistryPDA] = this.getGameRegistryPDA();
//       const [gameAccountPDA] = this.getGameAccountPDA(params.gameId);
//       const [gameEscrowPDA] = this.getGameEscrowPDA(gameAccountPDA);

//       const tx = await this.getProgram()
//         .methods.claimWinnings()
//         .accountsPartial({
//           claimer: this.wallet.publicKey,
//           gameAccount: gameAccountPDA,
//           gameRegistry: gameRegistryPDA,
//           gameEscrow: gameEscrowPDA,
//         })
//         .rpc();

//       return {
//         success: true,
//         data: { signature: tx, confirmed: true },
//         signature: tx,
//       };
//     } catch (error) {
//       return this.handleError("Failed to claim winnings", error);
//     }
//   }

//   /**
//    * Offer a draw in a chess game
//    */
//   async offerDraw(
//     params: OfferDrawParams
//   ): Promise<SdkResponse<TransactionResult>> {
//     try {
//       const [gameAccountPDA] = this.getGameAccountPDA(params.gameId);

//       const tx = await this.getProgram(true)
//         .methods.offerDraw()
//         .accountsPartial({
//           player: this.wallet.publicKey,
//           gameAccount: gameAccountPDA,
//         })
//         .rpc();

//       return {
//         success: true,
//         data: { signature: tx, confirmed: true },
//         signature: tx,
//       };
//     } catch (error) {
//       return this.handleError("Failed to offer draw", error);
//     }
//   }

//   /**
//    * Reject a draw offer in a chess game
//    */
//   async rejectDraw(
//     params: RejectDrawParams
//   ): Promise<SdkResponse<TransactionResult>> {
//     try {
//       const [gameAccountPDA] = this.getGameAccountPDA(params.gameId);

//       const tx = await this.getProgram(true)
//         .methods.rejectDraw()
//         .accountsPartial({
//           player: this.wallet.publicKey,
//           gameAccount: gameAccountPDA,
//         })
//         .rpc();

//       return {
//         success: true,
//         data: { signature: tx, confirmed: true },
//         signature: tx,
//       };
//     } catch (error) {
//       return this.handleError("Failed to reject draw offer", error);
//     }
//   }

//   /**
//    * Accept a draw offer in a chess game
//    */
//   async acceptDraw(
//     params: AcceptDrawParams
//   ): Promise<SdkResponse<TransactionResult>> {
//     try {
//       const [gameAccountPDA] = this.getGameAccountPDA(params.gameId);

//       const tx = await this.getProgram(true)
//         .methods.acceptDraw()
//         .accountsPartial({
//           player: this.wallet.publicKey,
//           gameAccount: gameAccountPDA,
//         })
//         .rpc();

//       return {
//         success: true,
//         data: { signature: tx, confirmed: true },
//         signature: tx,
//       };
//     } catch (error) {
//       return this.handleError("Failed to accept draw offer", error);
//     }
//   }

//   /**
//    * Forfeit a chess game
//    */
//   async forfeitGame(
//     params: ForfeitParams
//   ): Promise<SdkResponse<TransactionResult>> {
//     try {
//       const [gameAccountPDA] = this.getGameAccountPDA(params.gameId);

//       const tx = await this.getProgram(true)
//         .methods.forfeitGame()
//         .accountsPartial({
//           player: this.wallet.publicKey,
//           gameAccount: gameAccountPDA,
//         })
//         .rpc();

//       return {
//         success: true,
//         data: { signature: tx, confirmed: true },
//         signature: tx,
//       };
//     } catch (error) {
//       return this.handleError("Failed to forfeit game", error);
//     }
//   }

//   /**
//    * Close a chess game
//    */
//   async closeGame(gameId: number): Promise<SdkResponse<TransactionResult>> {
//     try {
//       const [gameAccountPDA] = this.getGameAccountPDA(gameId);
//       const [gameEscrowPDA] = this.getGameEscrowPDA(gameAccountPDA);
//       console.log("gameAccountPDA", gameAccountPDA.toBase58());

//       const gameAccountInfo = await this.connection.getAccountInfo(
//         gameAccountPDA
//       );

//       if (
//         gameAccountInfo?.owner.toBase58() ===
//         "DELeGGvXpWV2fqJUhqcF5ZSYMS4JTLjteaAMARRSaeSh"
//       ) {
//         await this.getProgram(true)
//           .methods.commitAndUndelegateGameAccount()
//           .accountsPartial({
//             payer: this.wallet.publicKey,
//             gameAccount: gameAccountPDA,
//           })
//           .rpc();

//         await new Promise((resolve) => setTimeout(resolve, 1000));
//       }

//       const tx = await this.getProgram(false)
//         .methods.closeGame()
//         .accountsPartial({
//           creator: this.wallet.publicKey,
//           gameAccount: gameAccountPDA,
//           gameEscrow: gameEscrowPDA,
//         })
//         .rpc();

//       return {
//         success: true,
//         data: { signature: tx, confirmed: true },
//         signature: tx,
//       };
//     } catch (error) {
//       console.error("Close game error:", error);
//       return this.handleError("Failed to close game", error);
//     }
//   }

//   // =============================================================================
//   // DATA FETCHING
//   // =============================================================================

//   /**
//    * Get game registry data
//    */
//   async getGameRegistry(): Promise<GameRegistryData> {
//     try {
//       const [gameRegistryPDA] = this.getGameRegistryPDA();
//       const data = await this.getProgram(false).account.gameRegistry.fetch(
//         gameRegistryPDA
//       );

//       return {
//         totalGamesCreated: data.totalGamesCreated.toNumber(),
//         activeGamesCount: data.activeGamesCount,
//         totalVolume: data.totalVolume.toNumber(),
//         platformFeesCollected: data.platformFeesCollected.toNumber(),
//         nextGameId: data.nextGameId.toNumber(),
//         registryBump: data.registryBump,
//       };
//     } catch (error) {
//       throw new ChessGameError(
//         "Failed to fetch game registry",
//         "FETCH_ERROR",
//         error
//       );
//     }
//   }

//   /**
//    * Get game account data
//    */
//   async getGameAccount(
//     gameId: number,
//     er: boolean = false
//   ): Promise<GameAccountData | null> {
//     try {
//       const [gameAccountPDA] = this.getGameAccountPDA(gameId);
//       const data = await this.getProgram(er).account.gameAccount.fetch(
//         gameAccountPDA
//       );

//       return this.parseGameAccountData(data);
//     } catch (error: any) {
//       if (error.message?.includes("Account does not exist")) {
//         return null;
//       }
//       throw new ChessGameError(
//         "Failed to fetch game account",
//         "FETCH_ERROR",
//         error
//       );
//     }
//   }

//   /**
//    * Get complete game information
//    */
//   async getGameInfo(gameId: number): Promise<GameInfo | null> {
//     try {
//       const [gameAccountPDA] = this.getGameAccountPDA(gameId);
//       const [gameEscrowPDA] = this.getGameEscrowPDA(gameAccountPDA);
//       const [moveHistoryPDA] = this.getMoveHistoryPDA(gameAccountPDA);

//       const [gameData, escrowData] = await Promise.all([
//         this.program.account.gameAccount.fetch(gameAccountPDA),
//         this.program.account.gameEscrow.fetch(gameEscrowPDA),
//         // this.program.account.moveHistory.fetch(moveHistoryPDA),
//       ]);

//       return {
//         gameAccount: gameAccountPDA,
//         gameData: this.parseGameAccountData(gameData),
//         escrowData: this.parseGameEscrowData(escrowData),
//         // moveHistoryData: this.parseMoveHistoryData(moveHistoryData),
//       };
//     } catch (error: any) {
//       if (error.message?.includes("Account does not exist")) {
//         return null;
//       }
//       throw new ChessGameError(
//         "Failed to fetch game info",
//         "FETCH_ERROR",
//         error
//       );
//     }
//   }

//   /**
//    * Get player profile
//    */
//   async getPlayerProfile(player: PublicKey): Promise<PlayerProfileData | null> {
//     try {
//       const [playerProfilePDA] = this.getPlayerProfilePDA(player);
//       // @ts-expect-error
//       const data = await this.program.account.playerProfile.fetch(
//         playerProfilePDA
//       );

//       return this.parsePlayerProfileData(data);
//     } catch (error: any) {
//       if (error.message?.includes("Account does not exist")) {
//         return null;
//       }
//       throw new ChessGameError(
//         "Failed to fetch player profile",
//         "FETCH_ERROR",
//         error
//       );
//     }
//   }

//   /**
//    * Get games by filter
//    */
//   async getGames(filter: GameFilter = {}): Promise<GameAccountData[]> {
//     try {
//       const registry = await this.getGameRegistry();
//       const games: GameAccountData[] = [];

//       // Fetch games up to current game ID
//       // for (let gameId = 1; gameId < registry.nextGameId; gameId++) {
//       //   try {
//       //     const gameData = await this.getGameAccount(gameId);

//       //     if (gameData && this.matchesFilter(gameData, filter)) {
//       //       games.push(gameData);
//       //     }
//       //   } catch (error) {
//       //     // Skip games that don't exist or can't be fetched
//       //     continue;
//       //   }
//       // }

//       for (
//         let gameId = registry.nextGameId - 1;
//         gameId >= Math.max(registry.nextGameId - 4, 0);
//         gameId--
//       ) {
//         try {
//           const gameData = await this.getGameAccount(gameId);

//           if (gameData && this.matchesFilter(gameData, filter)) {
//             games.push(gameData);
//           }
//         } catch (error) {
//           // Skip games that don't exist or can't be fetched
//           continue;
//         }
//       }

//       return games;
//     } catch (error) {
//       console.error("Get games error:", error);
//       throw new ChessGameError("Failed to fetch games", "FETCH_ERROR", error);
//     }
//   }

//   // =============================================================================
//   // CHESS UTILITIES
//   // =============================================================================

//   /**
//    * Get current game state for chess engine
//    */
//   async getGameState(gameId: number): Promise<GameState | null> {
//     try {
//       const gameData = await this.getGameAccount(gameId);
//       if (!gameData) return null;

//       return this.utils.parseGameState(gameData);
//     } catch (error) {
//       throw new ChessGameError(
//         "Failed to get game state",
//         "PARSE_ERROR",
//         error
//       );
//     }
//   }

//   /**
//    * Get escrow data for a game
//    */
//   async getGameEscrowData(gameId: number): Promise<GameEscrowData | null> {
//     try {
//       const [gameAccountPDA] = this.getGameAccountPDA(gameId);
//       const [gameEscrowPDA] = this.getGameEscrowPDA(gameAccountPDA);

//       const data = await this.getProgram().account.gameEscrow.fetch(
//         gameEscrowPDA
//       );

//       if (!data) return null;

//       return this.parseGameEscrowData(data);
//     } catch (error) {
//       throw new ChessGameError(
//         "Failed to get game state",
//         "PARSE_ERROR",
//         error
//       );
//     }
//   }

//   /**
//    * Get legal moves for current position
//    */
//   async getLegalMoves(gameId: number, square?: number): Promise<LegalMove[]> {
//     try {
//       const gameData = await this.getGameAccount(gameId);
//       if (!gameData) return [];

//       return this.utils.getLegalMoves(
//         gameData.boardState,
//         gameData.currentTurn,
//         gameData.castlingRights,
//         gameData.enPassantSquare,
//         square
//       );
//     } catch (error) {
//       throw new ChessGameError(
//         "Failed to get legal moves",
//         "PARSE_ERROR",
//         error
//       );
//     }
//   }

//   /**
//    * Convert board state to FEN notation
//    */
//   boardToFen(gameData: GameAccountData): string {
//     return this.utils.boardToFen(
//       gameData.boardState,
//       gameData.currentTurn,
//       gameData.castlingRights,
//       gameData.enPassantSquare,
//       gameData.halfmoveClock,
//       gameData.fullmoveNumber
//     );
//   }

//   // =============================================================================
//   // UTILITY FUNCTIONS
//   // =============================================================================

//   /**
//    * Get PDA for game registry
//    */
//   getGameRegistryPDA(): [PublicKey, number] {
//     return PublicKey.findProgramAddressSync(
//       [Buffer.from(CHESS_CONSTANTS.SEEDS.GAME_REGISTRY)],
//       this.program.programId
//     );
//   }

//   /**
//    * Get PDA for game account
//    */
//   getGameAccountPDA(gameId: number): [PublicKey, number] {
//     return PublicKey.findProgramAddressSync(
//       [
//         Buffer.from(CHESS_CONSTANTS.SEEDS.GAME),
//         new BN(gameId).toArrayLike(Buffer, "le", 8),
//       ],
//       this.program.programId
//     );
//   }

//   /**
//    * Get PDA for game escrow
//    */
//   getGameEscrowPDA(gameAccount: PublicKey): [PublicKey, number] {
//     return PublicKey.findProgramAddressSync(
//       [Buffer.from(CHESS_CONSTANTS.SEEDS.GAME_ESCROW), gameAccount.toBuffer()],
//       this.program.programId
//     );
//   }

//   /**
//    * Get PDA for move history
//    */
//   getMoveHistoryPDA(gameAccount: PublicKey): [PublicKey, number] {
//     return PublicKey.findProgramAddressSync(
//       [Buffer.from(CHESS_CONSTANTS.SEEDS.MOVE_HISTORY), gameAccount.toBuffer()],
//       this.program.programId
//     );
//   }

//   /**
//    * Get PDA for player profile
//    */
//   getPlayerProfilePDA(player: PublicKey): [PublicKey, number] {
//     return PublicKey.findProgramAddressSync(
//       [Buffer.from(CHESS_CONSTANTS.SEEDS.PLAYER_PROFILE), player.toBuffer()],
//       this.program.programId
//     );
//   }

//   /**
//    * Get wallet balance
//    */
//   async getBalance(): Promise<number> {
//     return await this.connection.getBalance(this.wallet.publicKey);
//   }

//   /**
//    * Convert lamports to SOL
//    */
//   lamportsToSol(lamports: number): number {
//     return lamports / LAMPORTS_PER_SOL;
//   }

//   /**
//    * Convert SOL to lamports
//    */
//   solToLamports(sol: number): number {
//     return sol * LAMPORTS_PER_SOL;
//   }

//   // =============================================================================
//   // PRIVATE HELPERS
//   // =============================================================================

//   private parseGameAccountData(data: any): GameAccountData {
//     return {
//       gameId: data.gameId.toNumber(),
//       bump: data.bump,
//       playerWhite: data.playerWhite,
//       playerBlack: data.playerBlack || undefined,
//       playerWhiteDeposited: data.playerWhiteDeposited,
//       playerBlackDeposited: data.playerBlackDeposited,
//       gameStatus: this.parseGameStatus(data.gameStatus),
//       currentTurn: this.parsePlayerColor(data.currentTurn),
//       boardState: Array.from(data.boardState),
//       moveCount: data.moveCount,
//       halfmoveClock: data.halfmoveClock,
//       fullmoveNumber: data.fullmoveNumber,
//       castlingRights: data.castlingRights,
//       enPassantSquare: data.enPassantSquare || undefined,
//       kingWhiteSquare: data.kingWhiteSquare,
//       kingBlackSquare: data.kingBlackSquare,
//       lastMove: data.lastMove || undefined,
//       entryFee: data.entryFee.toNumber(),
//       totalPrizePool: data.totalPrizePool.toNumber(),
//       platformFeePercentage: data.platformFeePercentage,
//       winner: data.winner || undefined,
//       gameResult: this.parseGameResult(data.gameResult),
//       createdAt: data.createdAt.toNumber(),
//       startedAt: data.startedAt ? data.startedAt.toNumber() : undefined,
//       lastMoveAt: data.lastMoveAt ? data.lastMoveAt.toNumber() : undefined,
//       finishedAt: data.finishedAt ? data.finishedAt.toNumber() : undefined,
//       moveTimeLimit: data.moveTimeLimit || undefined,
//       totalTimeLimitWhite: data.totalTimeLimitWhite || undefined,
//       totalTimeLimitBlack: data.totalTimeLimitBlack || undefined,
//       timeUsedWhite: data.timeUsedWhite,
//       timeUsedBlack: data.timeUsedBlack,
//       ratedGame: data.ratedGame,
//       allowDrawOffers: data.allowDrawOffers,

//       drawOfferPending: data.drawOfferPending || false,
//       drawOfferedAt: data.drawOfferedAt
//         ? data.drawOfferedAt.toNumber()
//         : undefined,
//       drawOfferedBy: data.drawOfferedBy
//         ? this.parsePlayerColor(data.drawOfferedBy)
//         : undefined,
//     };
//   }

//   private parseGameEscrowData(data: any): GameEscrowData {
//     return {
//       gameAccount: data.gameAccount,
//       escrowBump: data.escrowBump,
//       totalDeposited: data.totalDeposited.toNumber(),
//       whiteDeposit: data.whiteDeposit.toNumber(),
//       blackDeposit: data.blackDeposit.toNumber(),
//       platformFeeReserved: data.platformFeeReserved.toNumber(),
//       isLocked: data.isLocked,
//       whiteClaimed: data.whiteClaimed,
//       blackClaimed: data.blackClaimed,
//       whiteClaimedAmount: data.whiteClaimedAmount.toNumber(),
//       blackClaimedAmount: data.blackClaimedAmount.toNumber(),
//       distributionComplete: data.distributionComplete,
//     };
//   }

//   private parseMoveHistoryData(data: any): MoveHistoryData {
//     return {
//       gameAccount: data.gameAccount,
//       historyBump: data.historyBump,
//       moves: data.moves.map(this.parseChessMove),
//       pgnNotation: data.pgnNotation,
//     };
//   }

//   private parsePlayerProfileData(data: any): PlayerProfileData {
//     return {
//       player: data.player,
//       profileBump: data.profileBump,
//       gamesPlayed: data.gamesPlayed,
//       gamesWon: data.gamesWon,
//       gamesLost: data.gamesLost,
//       gamesDrawn: data.gamesDrawn,
//       totalEarnings: data.totalEarnings.toNumber(),
//       totalLosses: data.totalLosses.toNumber(),
//       currentRating: data.currentRating,
//       peakRating: data.peakRating,
//       ratingHistory: data.ratingHistory,
//       username: data.username,
//       countryCode: data.countryCode || undefined,
//       createdAt: data.createdAt.toNumber(),
//       lastActive: data.lastActive.toNumber(),
//       preferredTimeControl: data.preferredTimeControl || undefined,
//       autoAcceptChallenges: data.autoAcceptChallenges,
//     };
//   }

//   private parseChessMove(data: any): ChessMove {
//     return {
//       fromSquare: data.fromSquare,
//       toSquare: data.toSquare,
//       pieceMoved: this.parsePieceType(data.pieceMoved),
//       capturedPiece: data.capturedPiece
//         ? this.parsePieceType(data.capturedPiece)
//         : undefined,
//       promotionPiece: data.promotionPiece
//         ? this.parsePieceType(data.promotionPiece)
//         : undefined,
//       specialMove: this.parseSpecialMove(data.specialMove),
//       timestamp: data.timestamp.toNumber(),
//       moveNotation: data.moveNotation,
//       timeTaken: data.timeTaken,
//     };
//   }

//   private parseGameStatus(status: any): GameStatus {
//     if (status.waitingForPlayer) return GameStatus.WaitingForPlayer;
//     if (status.inProgress) return GameStatus.InProgress;
//     if (status.finished) return GameStatus.Finished;
//     if (status.cancelled) return GameStatus.Cancelled;
//     if (status.disputed) return GameStatus.Disputed;
//     if (status.timedOut) return GameStatus.TimedOut;
//     return GameStatus.WaitingForPlayer;
//   }

//   private parsePlayerColor(color: any): PlayerColor {
//     return color.white ? PlayerColor.White : PlayerColor.Black;
//   }

//   private parseGameResult(result: any): GameResult {
//     const keys = Object.keys(result);
//     return (keys[0] as GameResult) || GameResult.None;
//   }

//   private parsePieceType(piece: any): PieceType {
//     const keys = Object.keys(piece);
//     return (keys[0] as PieceType) || PieceType.Empty;
//   }

//   private parseSpecialMove(move: any): any {
//     const keys = Object.keys(move);
//     return keys[0] || "none";
//   }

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

//   private subscribeToAccountInfo(
//     connection: Connection,
//     address: PublicKey,
//     onAccountChange: (
//       accountInfo: AccountInfo<Buffer<ArrayBufferLike>> | null
//     ) => void
//   ) {
//     let ignoreFetch = false;
//     connection.getAccountInfo(address).then(
//       (accountInfo) => {
//         if (ignoreFetch) {
//           return;
//         }
//         onAccountChange(accountInfo);
//       },
//       (error) => {
//         console.log("Error fetching accountInfo", error);
//         onAccountChange(null);
//       }
//     );
//     const subscription = connection.onAccountChange(address, (accountInfo) => {
//       ignoreFetch = true;
//       onAccountChange(accountInfo);
//     });
//     return () => {
//       ignoreFetch = true;
//       connection.removeAccountChangeListener(subscription);
//     };
//   }
// }
