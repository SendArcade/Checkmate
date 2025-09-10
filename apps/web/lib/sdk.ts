import {
  ChessGameSDK,
  CreateGameParams,
  MakeMoveParams,
  SdkResponse,
  TransactionResult,
  LegalMove,
  GameStatus,
  PieceType,
  ChessGameError,
  GameNotFoundError,
  ClaimWinningsParams,
  OfferDrawParams,
  RejectDrawParams,
  AcceptDrawParams,
  ForfeitParams,
  CancelParams,
  ChessUtils,
  JoinGameParams,
  fetchGameAccount,
  getGameAccountPDA,
  GameAccount,
  fetchAllGameAccountWithFilter,
  decodeGameAccount,
  getPlatformConfigPDA,
  fetchPlatformConfig,
} from "@checkmate/sdk";
import {
  address,
  Address,
  Rpc,
  RpcSubscriptions,
  SolanaRpcApi,
  SolanaRpcSubscriptionsApi,
  fetchEncodedAccount,
  MaybeEncodedAccount,
  isSome,
  getBase64Encoder,
  TransactionSigner,
} from "@solana/kit";
import { buildAndSendTransactionWithPrivy } from "./tx";

import type { WalletWithMetadata } from "@privy-io/react-auth";
import { USDC } from "./common";

// Platform Config PDA: 84GjXSsKEob39wG6aVkzsH7EMoYNu4QY6W4g6CoJkzNj
// IntegratorId CyHUEVsYUJwT74YBvHPZwhrFcxdGc56YSJoKmszFAgQL
// integratorConfigPDA Bc8JYzzurqAkUkPWshMmjEmJQtsB5fk3J6xFkjfFBNLh

export const INTEGRATOR_ID =
  "CyHUEVsYUJwT74YBvHPZwhrFcxdGc56YSJoKmszFAgQL" as Address<"CyHUEVsYUJwT74YBvHPZwhrFcxdGc56YSJoKmszFAgQL">;

export const TOKEN_MINT = USDC.address as Address<typeof USDC.address>;

export class ChessGameClient {
  private sdk: ChessGameSDK;
  private utils: ChessUtils;
  private rpc: Rpc<SolanaRpcApi>;
  private rpcSubscriptions: RpcSubscriptions<SolanaRpcSubscriptionsApi>;
  private erRpc: Rpc<SolanaRpcApi>;
  private erRpcSubscriptions: RpcSubscriptions<SolanaRpcSubscriptionsApi>;
  private signer?: TransactionSigner;
  private wallet?: WalletWithMetadata;

  constructor(
    rpc: Rpc<SolanaRpcApi>,
    rpcSubscriptions: RpcSubscriptions<SolanaRpcSubscriptionsApi>,
    erRpc: Rpc<SolanaRpcApi>,
    erRpcSubscriptions: RpcSubscriptions<SolanaRpcSubscriptionsApi>,
    wallet?: WalletWithMetadata
  ) {
    this.rpc = rpc;
    this.rpcSubscriptions = rpcSubscriptions;
    this.erRpc = erRpc;
    this.erRpcSubscriptions = erRpcSubscriptions;
    this.sdk = new ChessGameSDK();
    this.utils = new ChessUtils();

    this.wallet = wallet;
    if (wallet && wallet.address) {
      this.signer = {
        address: address(wallet.address),
      } as TransactionSigner;
    }
  }

  /**
   * Create a new chess game
   */
  async createGame(params: {
    entryFee: number;
    timeControl?: any;
    ratedGame?: boolean;
    allowDrawOffers?: boolean;
  }): Promise<SdkResponse<{ gameId: number; gameAccount: Address }>> {
    try {
      if (!this.wallet || !this.signer) {
        throw new ChessGameError("Wallet not connected");
      }

      if (params.entryFee < 0) {
        throw new ChessGameError("Entry fee cannot be negative");
      }

      const createGameParams: CreateGameParams = {
        rpc: this.rpc,
        creator: this.signer,
        entryFee: BigInt(params.entryFee * 10 ** USDC.decimals),
        integratorId: INTEGRATOR_ID,
        tokenMint: TOKEN_MINT,
        timeControl: params.timeControl || null,
        ratedGame: params.ratedGame || false,
        allowDrawOffers: params.allowDrawOffers !== false,
      };

      const { instruction, gameId, gameAccountAddress } =
        await this.sdk.createGameIx(createGameParams);

      const signature = await buildAndSendTransactionWithPrivy(
        this.rpc,
        [instruction],
        this.wallet
      );

      return {
        success: true,
        data: { gameId: Number(gameId), gameAccount: gameAccountAddress },
        signature,
      };
    } catch (error) {
      console.error(error);
      return this.handleError("Failed to create game", error);
    }
  }

  /**
   * Cancel a chess game
   */
  async cancelGame(gameId: number): Promise<SdkResponse<TransactionResult>> {
    try {
      if (!this.wallet || !this.signer) {
        throw new ChessGameError("Wallet not connected");
      }

      const params: CancelParams = {
        creator: this.signer,
        gameId: BigInt(gameId),
        integratorId: INTEGRATOR_ID,
        tokenMint: TOKEN_MINT,
      };

      const { instruction } = await this.sdk.cancelGameIx(params);

      const signature = await buildAndSendTransactionWithPrivy(
        this.rpc,
        [instruction],
        this.wallet
      );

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
      if (!this.wallet || !this.signer) {
        throw new ChessGameError("Wallet not connected");
      }

      const [gamePDA] = await getGameAccountPDA(INTEGRATOR_ID, BigInt(gameId));
      const gameAccount = await fetchGameAccount(this.rpc, gamePDA);
      if (!gameAccount.data) {
        throw new GameNotFoundError(gameId);
      }

      const gameData = gameAccount.data;

      if (gameData.gameStatus !== GameStatus.WaitingForPlayer) {
        throw new ChessGameError("Game is not waiting for players");
      }

      if (isSome(gameData.playerBlack)) {
        throw new ChessGameError("Game is already full");
      }

      if (gameData.playerWhite === this.signer.address) {
        throw new ChessGameError("Cannot join your own game");
      }

      const params: JoinGameParams = {
        player: this.signer,
        gameId: BigInt(gameId),
        integratorId: INTEGRATOR_ID,
        tokenMint: TOKEN_MINT,
      };

      const { instruction } = await this.sdk.joinGameIx(params);

      const signature = await buildAndSendTransactionWithPrivy(
        this.rpc,
        [instruction],
        this.wallet
      );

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
      if (!this.wallet || !this.signer) {
        throw new ChessGameError("Wallet not connected");
      }

      const makeMoveParams: MakeMoveParams = {
        player: this.signer,
        gameId: BigInt(params.gameId),
        fromSquare: params.fromSquare,
        toSquare: params.toSquare,
        promotionPiece: params.promotionPiece,
        integratorId: INTEGRATOR_ID,
      };

      const { instruction } = await this.sdk.makeMoveIx(makeMoveParams);

      const signature = await buildAndSendTransactionWithPrivy(
        this.erRpc,
        [instruction],
        this.wallet,
        [],
        "confirmed",
        true
      );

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
      if (!this.wallet || !this.signer) {
        throw new ChessGameError("Wallet not connected");
      }

      const [platformPDA] = await getPlatformConfigPDA();

      const gameAccount = await fetchPlatformConfig(this.rpc, platformPDA);

      const params: ClaimWinningsParams = {
        rpc: this.rpc,
        player: this.signer,
        gameId: BigInt(gameId),
        integratorId: INTEGRATOR_ID,
        tokenMint: TOKEN_MINT,
      };

      const { instruction } = await this.sdk.claimWinningsIx(params);

      const signature = await buildAndSendTransactionWithPrivy(
        this.rpc,
        [instruction],
        this.wallet
      );

      console.log("signature", signature);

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
      if (!this.wallet || !this.signer) {
        throw new ChessGameError("Wallet not connected");
      }

      const params: OfferDrawParams = {
        player: this.signer,
        gameId: BigInt(gameId),
        integratorId: INTEGRATOR_ID,
      };

      const { instruction } = await this.sdk.offerDrawIx(params);

      const signature = await buildAndSendTransactionWithPrivy(
        this.erRpc,
        [instruction],
        this.wallet,
        [],
        "confirmed",
        true
      );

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
      if (!this.wallet || !this.signer) {
        throw new ChessGameError("Wallet not connected");
      }

      const params: RejectDrawParams = {
        player: this.signer,
        gameId: BigInt(gameId),
        integratorId: INTEGRATOR_ID,
      };

      const { instruction } = await this.sdk.rejectDrawIx(params);

      const signature = await buildAndSendTransactionWithPrivy(
        this.erRpc,
        [instruction],
        this.wallet,
        [],
        "confirmed",
        true
      );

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
      if (!this.wallet || !this.signer) {
        throw new ChessGameError("Wallet not connected");
      }

      const params: AcceptDrawParams = {
        player: this.signer,
        gameId: BigInt(gameId),
        integratorId: INTEGRATOR_ID,
      };

      const { instruction } = await this.sdk.acceptDrawIx(params);

      const signature = await buildAndSendTransactionWithPrivy(
        this.erRpc,
        [instruction],
        this.wallet,
        [],
        "confirmed",
        true
      );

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
      if (!this.wallet || !this.signer) {
        throw new ChessGameError("Wallet not connected");
      }

      const params: ForfeitParams = {
        player: this.signer,
        gameId: BigInt(gameId),
        integratorId: INTEGRATOR_ID,
      };

      const { instruction } = await this.sdk.forfeitGameIx(params);

      const signature = await buildAndSendTransactionWithPrivy(
        this.erRpc,
        [instruction],
        this.wallet,
        [],
        "confirmed",
        true
      );

      return {
        success: true,
        data: { signature, confirmed: true },
        signature,
      };
    } catch (error) {
      return this.handleError("Failed to forfeit game", error);
    }
  }

  /**
   * Get game account data
   */
  async getGameAccount(
    gameId: number,
    er: boolean = false
  ): Promise<GameAccount | null> {
    const [gamePDA] = await getGameAccountPDA(INTEGRATOR_ID, BigInt(gameId));
    const gameAccount = await fetchGameAccount(
      er ? this.erRpc : this.rpc,
      gamePDA
    );
    return gameAccount.data || null;
  }

  /**
   * Get games
   */
  async getGames(): Promise<GameAccount[]> {
    const result = await fetchAllGameAccountWithFilter(this.rpc);
    return result.map((r) => r.data);
  }

  // =============================================================================
  // CHESS UTILITIES
  // =============================================================================

  /**
   * Get legal moves for current position
   */
  async getLegalMoves(gameId: number, square?: number): Promise<LegalMove[]> {
    try {
      const gameData = await this.getGameAccount(gameId);
      if (!gameData) return [];

      return this.utils.getLegalMoves(
        Array.from(gameData.boardState),
        gameData.currentTurn,
        gameData.castlingRights,
        isSome(gameData.enPassantSquare)
          ? gameData.enPassantSquare.value
          : undefined,
        square
      );
    } catch (error) {
      throw new ChessGameError(
        "Failed to get legal moves",
        "PARSE_ERROR",
        error
      );
    }
  }

  /**
   * Display board in console (useful for debugging)
   */
  displayBoard(gameData: GameAccount, title?: string): void {
    this.utils.displayBoard(Array.from(gameData.boardState), title);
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

  private async subscribeToAccountInfo(
    address: Address,
    onAccountChange: (accountInfo: MaybeEncodedAccount<string> | null) => void,
    er: boolean = false
  ) {
    let ignoreFetch = false;

    const rpc = er ? this.erRpc : this.rpc;
    const rpcSubscriptions = er
      ? this.erRpcSubscriptions
      : this.rpcSubscriptions;

    fetchEncodedAccount(rpc, address)
      .then((response) => {
        if (ignoreFetch) {
          return;
        }
        onAccountChange(response);
      })
      .catch((error) => {
        onAccountChange(null);
      });

    const abortController = new AbortController();
    const notifications = await rpcSubscriptions
      .accountNotifications(address, {
        commitment: "confirmed",
        encoding: "base64",
      })
      .subscribe({ abortSignal: abortController.signal });

    (async () => {
      for await (const notification of notifications) {
        ignoreFetch = true;

        const encodedData = getBase64Encoder().encode(
          notification.value.data[0]
        );

        const data: MaybeEncodedAccount<string> = {
          address: address,
          exists: true,
          executable: notification.value.executable,
          lamports: notification.value.lamports,
          programAddress: notification.value.owner,
          space: notification.value.space,
          data: encodedData as any,
        };

        onAccountChange(data);
      }
    })();

    return () => {
      ignoreFetch = true;
      abortController.abort();
    };
  }

  public subscribeToGameAccount(
    gameId: number,
    callback: (gameAccount: GameAccount | null) => void,
    er: boolean = false
  ) {
    const getGamePDA = async () => {
      const [gamePDA] = await getGameAccountPDA(INTEGRATOR_ID, BigInt(gameId));
      return gamePDA;
    };

    const gamePDAPromise = getGamePDA();

    // Set up a flag to track if we've unsubscribed
    let unsubscribed = false;
    let cleanup: (() => void) | null = null;

    gamePDAPromise
      .then(async (gamePDA) => {
        if (unsubscribed) return;

        cleanup = await this.subscribeToAccountInfo(
          gamePDA,
          (encodedAccount) => {
            if (encodedAccount === null) {
              callback(null);
              return;
            }

            try {
              const gameAccount = decodeGameAccount(encodedAccount);
              if (gameAccount.exists) {
                callback(gameAccount.data);
              } else {
                callback(null);
              }
            } catch (error) {
              console.error("Error decoding game account:", error);
              callback(null);
            }
          },
          er
        );
      })
      .catch((error) => {
        console.error("Error getting game PDA:", error);
        callback(null);
      });

    return () => {
      unsubscribed = true;
      if (cleanup) {
        cleanup();
      }
    };
  }
}

export * from "@checkmate/sdk";
