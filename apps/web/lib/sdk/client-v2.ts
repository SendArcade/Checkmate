import {
  Connection,
  PublicKey,
  SystemProgram,
  LAMPORTS_PER_SOL,
  ComputeBudgetProgram,
  Transaction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import { BN } from "@coral-xyz/anchor";
import { AnchorWallet } from "@solana/wallet-adapter-react";

import {
  ChessGameSDK,
  CreateGameParams,
  MakeMoveParams,
  GameFilter,
  SdkResponse,
  TransactionResult,
  GameInfo,
  GameAccountData,
  GameEscrowData,
  GameRegistryData,
  ChessMove,
  GameState,
  LegalMove,
  PlayerColor,
  GameStatus,
  PieceType,
  CHESS_CONSTANTS,
  ChessGameError,
  GameNotFoundError,
  GameResult,
  ClaimWinningsParams,
  OfferDrawParams,
  RejectDrawParams,
  AcceptDrawParams,
  ForfeitParams,
  CancelParams,
  ChessUtils,
  JoinGameParams,
} from "@checkmate/sdk";

/**
 * Enhanced Chess Game Client with improved error handling and transaction management
 */
export class ChessGameClient {
  // private connection: Connection;
  private sdk: ChessGameSDK;
  private wallet: AnchorWallet;
  private utils: ChessUtils;

  constructor(wallet: AnchorWallet) {
    // this.connection = new Connection(
    //   rpcUrl ||
    //     process.env.NEXT_PUBLIC_RPC_URL ||
    //     "https://api.mainnet-beta.solana.com",
    //   "confirmed"
    // );

    this.wallet = wallet;
    this.sdk = new ChessGameSDK(
      process.env.NEXT_PUBLIC_RPC_URL!,
      process.env.NEXT_PUBLIC_ER_RPC_URL!
    );
    this.utils = new ChessUtils();
  }

  /**
   * Initialize the chess game program (admin only)
   */
  async initializeProgram(): Promise<SdkResponse<TransactionResult>> {
    try {
      const { instruction } = await this.sdk.initializeProgramIx({
        admin: this.wallet.publicKey,
      });

      const transaction = new Transaction().add(instruction);
      const signature = await this.sendTransaction(transaction);

      return {
        success: true,
        data: { signature, confirmed: true },
        signature,
      };
    } catch (error) {
      return this.handleError("Failed to initialize program", error);
    }
  }

  /**
   * Create a new chess game
   */
  async createGame(params: {
    entryFee: number; // in SOL
    timeControl?: any;
    ratedGame?: boolean;
    allowDrawOffers?: boolean;
  }): Promise<SdkResponse<{ gameId: number; gameAccount: PublicKey }>> {
    try {
      console.log("Creating game with params:", params);

      if (params.entryFee < 0) {
        throw new ChessGameError("Entry fee cannot be negative");
      }

      const createGameParams: CreateGameParams = {
        creator: this.wallet.publicKey,
        entryFee: new BN(params.entryFee * LAMPORTS_PER_SOL),
        timeControl: params.timeControl || null,
        ratedGame: params.ratedGame || false,
        allowDrawOffers: params.allowDrawOffers !== false,
      };

      const { instruction, gameId, gameAccountAddress } =
        await this.sdk.createGameIx(createGameParams);

      console.log("Game account address:", gameAccountAddress.toBase58());

      const transaction = new Transaction().add(instruction);
      const signature = await this.sendTransaction(transaction);

      return {
        success: true,
        data: { gameId, gameAccount: gameAccountAddress },
        signature,
      };
    } catch (error) {
      return this.handleError("Failed to create game", error);
    }
  }

  /**
   * Cancel a chess game
   */
  async cancelGame(gameId: number): Promise<SdkResponse<TransactionResult>> {
    try {
      const params: CancelParams = {
        creator: this.wallet.publicKey,
        gameId,
      };

      const { instruction } = await this.sdk.cancelGameIx(params);
      const transaction = new Transaction().add(instruction);
      const signature = await this.sendTransaction(transaction);

      return {
        success: true,
        data: { signature, confirmed: true },
        signature,
      };
    } catch (error) {
      return this.handleError("Failed to cancel game", error);
    }
  }

  /**
   * Join an existing game
   */
  async joinGame(gameId: number): Promise<SdkResponse<TransactionResult>> {
    try {
      // Validate game exists and can be joined
      const gameData = await this.sdk.getGameAccount(gameId);
      if (!gameData) {
        throw new GameNotFoundError(gameId);
      }

      if (gameData.gameStatus !== GameStatus.WaitingForPlayer) {
        throw new ChessGameError("Game is not waiting for players");
      }

      if (gameData.playerBlack) {
        throw new ChessGameError("Game is already full");
      }

      if (gameData.playerWhite.equals(this.wallet.publicKey)) {
        throw new ChessGameError("Cannot join your own game");
      }

      const params: JoinGameParams = {
        player: this.wallet.publicKey,
        gameId,
      };

      const { instruction } = await this.sdk.joinGameIx(params);
      const transaction = new Transaction().add(instruction);
      const signature = await this.sendTransaction(transaction);

      return {
        success: true,
        data: { signature, confirmed: true },
        signature,
      };
    } catch (error) {
      console.error("Join game error:", error);
      return this.handleError("Failed to join game", error);
    }
  }

  /**
   * Make a move in a chess game
   */
  async makeMove(params: {
    gameId: number;
    fromSquare: number | string;
    toSquare: number | string;
    promotionPiece?: PieceType;
  }): Promise<SdkResponse<TransactionResult>> {
    try {
      const makeMoveParams: MakeMoveParams = {
        player: this.wallet.publicKey,
        gameId: params.gameId,
        fromSquare: params.fromSquare,
        toSquare: params.toSquare,
        promotionPiece: params.promotionPiece,
      };

      const { instruction } = await this.sdk.makeMoveIx(makeMoveParams);

      const transaction = new Transaction()
        .add(
          ComputeBudgetProgram.setComputeUnitLimit({
            units: 500_000,
          })
        )
        .add(
          ComputeBudgetProgram.setComputeUnitPrice({
            microLamports: 30,
          })
        )
        .add(instruction);

      const signature = await this.sendTransaction(transaction, true);

      return {
        success: true,
        data: { signature, confirmed: true },
        signature,
      };
    } catch (error) {
      return this.handleError("Failed to make move", error);
    }
  }

  /**
   * Claim winnings from a completed game
   */
  async claimWinnings(gameId: number): Promise<SdkResponse<TransactionResult>> {
    try {
      const params: ClaimWinningsParams = {
        player: this.wallet.publicKey,
        gameId,
      };

      const { instruction } = await this.sdk.claimWinningsIx(params);
      const transaction = new Transaction().add(instruction);
      const signature = await this.sendTransaction(transaction);

      return {
        success: true,
        data: { signature, confirmed: true },
        signature,
      };
    } catch (error) {
      return this.handleError("Failed to claim winnings", error);
    }
  }

  /**
   * Offer a draw in a chess game
   */
  async offerDraw(gameId: number): Promise<SdkResponse<TransactionResult>> {
    try {
      const params: OfferDrawParams = {
        player: this.wallet.publicKey,
        gameId,
      };

      const { instruction } = await this.sdk.offerDrawIx(params);
      const transaction = new Transaction().add(instruction);
      const signature = await this.sendTransaction(transaction);

      return {
        success: true,
        data: { signature, confirmed: true },
        signature,
      };
    } catch (error) {
      return this.handleError("Failed to offer draw", error);
    }
  }

  /**
   * Reject a draw offer in a chess game
   */
  async rejectDraw(gameId: number): Promise<SdkResponse<TransactionResult>> {
    try {
      const params: RejectDrawParams = {
        player: this.wallet.publicKey,
        gameId,
      };

      const { instruction } = await this.sdk.rejectDrawIx(params);
      const transaction = new Transaction().add(instruction);
      const signature = await this.sendTransaction(transaction);

      return {
        success: true,
        data: { signature, confirmed: true },
        signature,
      };
    } catch (error) {
      return this.handleError("Failed to reject draw offer", error);
    }
  }

  /**
   * Accept a draw offer in a chess game
   */
  async acceptDraw(gameId: number): Promise<SdkResponse<TransactionResult>> {
    try {
      const params: AcceptDrawParams = {
        player: this.wallet.publicKey,
        gameId,
      };

      const { instruction } = await this.sdk.acceptDrawIx(params);
      const transaction = new Transaction().add(instruction);
      const signature = await this.sendTransaction(transaction);

      return {
        success: true,
        data: { signature, confirmed: true },
        signature,
      };
    } catch (error) {
      return this.handleError("Failed to accept draw offer", error);
    }
  }

  /**
   * Forfeit a chess game
   */
  async forfeitGame(gameId: number): Promise<SdkResponse<TransactionResult>> {
    try {
      const params: ForfeitParams = {
        player: this.wallet.publicKey,
        gameId,
      };

      const { instruction } = await this.sdk.forfeitGameIx(params);
      const transaction = new Transaction().add(instruction);
      const signature = await this.sendTransaction(transaction);

      return {
        success: true,
        data: { signature, confirmed: true },
        signature,
      };
    } catch (error) {
      return this.handleError("Failed to forfeit game", error);
    }
  }

  // =============================================================================
  // DATA FETCHING METHODS
  // =============================================================================

  /**
   * Get game registry data
   */
  async getGameRegistry(): Promise<GameRegistryData> {
    return this.sdk.getGameRegistry();
  }

  /**
   * Get game account data
   */
  async getGameAccount(
    gameId: number,
    er: boolean = false
  ): Promise<GameAccountData | null> {
    return this.sdk.getGameAccount(gameId, er);
  }

  /**
   * Get complete game information
   */
  async getGameInfo(gameId: number): Promise<GameInfo | null> {
    return this.sdk.getGameInfo(gameId);
  }

  /**
   * Get games by filter
   */
  async getGames(filter: GameFilter = {}): Promise<GameAccountData[]> {
    try {
      const registry = await this.sdk.getGameRegistry();
      const games: GameAccountData[] = [];

      // Fetch recent games (last 10)
      for (
        let gameId = registry.nextGameId - 1;
        gameId >= Math.max(registry.nextGameId - 10, 0);
        gameId--
      ) {
        try {
          const gameData = await this.sdk.getGameAccount(gameId);

          if (gameData && this.matchesFilter(gameData, filter)) {
            games.push(gameData);
          }
        } catch (error) {
          // Skip games that don't exist or can't be fetched
          continue;
        }
      }

      return games;
    } catch (error) {
      console.error("Get games error:", error);
      throw new ChessGameError("Failed to fetch games", "FETCH_ERROR", error);
    }
  }

  // =============================================================================
  // CHESS UTILITIES
  // =============================================================================

  /**
   * Get current game state for chess engine
   */
  async getGameState(gameId: number): Promise<GameState | null> {
    return this.sdk.getGameState(gameId);
  }

  /**
   * Get escrow data for a game
   */
  async getGameEscrowData(gameId: number): Promise<GameEscrowData | null> {
    return this.sdk.getGameEscrowData(gameId);
  }

  /**
   * Get legal moves for current position
   */
  async getLegalMoves(gameId: number, square?: number): Promise<LegalMove[]> {
    return this.sdk.getLegalMoves(gameId, square);
  }

  /**
   * Display board in console (useful for debugging)
   */
  displayBoard(gameData: GameAccountData, title?: string): void {
    this.utils.displayBoard(gameData.boardState, title);
  }

  // =============================================================================
  // UTILITY FUNCTIONS
  // =============================================================================

  /**
   * Get wallet balance
   */
  // async getBalance(): Promise<number> {
  //   return await this.connection.getBalance(this.wallet.publicKey);
  // }

  /**
   * Convert lamports to SOL
   */
  lamportsToSol(lamports: number): number {
    return lamports / LAMPORTS_PER_SOL;
  }

  /**
   * Convert SOL to lamports
   */
  solToLamports(sol: number): number {
    return sol * LAMPORTS_PER_SOL;
  }

  /**
   * Send transaction with proper error handling
   */
  private async sendTransaction(
    transaction: Transaction,
    er: boolean = false
  ): Promise<string> {
    const normalConnection = new Connection(
      process.env.NEXT_PUBLIC_RPC_URL!,
      "confirmed"
    );

    const erConnection = new Connection(
      process.env.NEXT_PUBLIC_ER_RPC_URL!,
      "confirmed"
    );

    const connection = er ? erConnection : normalConnection;

    const { blockhash } = await connection.getLatestBlockhash();
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = this.wallet.publicKey;

    const signedTransaction = await this.wallet.signTransaction(transaction);
    const signature = await connection.sendRawTransaction(
      signedTransaction.serialize()
    );

    await connection.confirmTransaction(signature, "confirmed");
    return signature;
  }

  /**
   * Check if game matches filter criteria
   */
  private matchesFilter(
    gameData: GameAccountData,
    filter: GameFilter
  ): boolean {
    if (filter.status && gameData.gameStatus !== filter.status) return false;
    if (
      filter.player &&
      !gameData.playerWhite.equals(filter.player) &&
      (!gameData.playerBlack || !gameData.playerBlack.equals(filter.player))
    )
      return false;
    if (filter.minEntryFee && gameData.entryFee < filter.minEntryFee)
      return false;
    if (filter.maxEntryFee && gameData.entryFee > filter.maxEntryFee)
      return false;
    if (filter.ratedOnly && !gameData.ratedGame) return false;

    return true;
  }

  /**
   * Handle errors consistently
   */
  private handleError(message: string, error: any): SdkResponse<never> {
    console.error(message, error);

    let errorMessage = message;
    if (error instanceof ChessGameError) {
      errorMessage = error.message;
    } else if (error.message) {
      errorMessage = `${message}: ${error.message}`;
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
}

// =============================================================================
// USAGE EXAMPLE
// =============================================================================

/*
// Example usage in your React component or application

import { ChessGameClient } from './client';
import { useWallet } from '@solana/wallet-adapter-react';

function ChessGame() {
  const wallet = useWallet();
  const [client, setClient] = useState<ChessGameClient | null>(null);

  useEffect(() => {
    if (wallet.publicKey && wallet.signTransaction) {
      const chessClient = new ChessGameClient(
        wallet as AnchorWallet,
        process.env.NEXT_PUBLIC_RPC_URL
      );
      setClient(chessClient);
    }
  }, [wallet]);

  const createGame = async () => {
    if (!client) return;
    
    const result = await client.createGame({
      entryFee: 0.1, // 0.1 SOL
      ratedGame: true,
      allowDrawOffers: true,
    });

    if (result.success) {
      console.log('Game created:', result.data);
    } else {
      console.error('Failed to create game:', result.error);
    }
  };

  const makeMove = async (gameId: number) => {
    if (!client) return;

    const result = await client.makeMove({
      gameId,
      fromSquare: 'e2',
      toSquare: 'e4',
    });

    if (result.success) {
      console.log('Move made:', result.signature);
    } else {
      console.error('Failed to make move:', result.error);
    }
  };

  // ... rest of your component
}
*/
