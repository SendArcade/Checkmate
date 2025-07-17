import {
  Connection,
  SystemProgram,
  GetProgramAccountsFilter,
  Commitment,
  PublicKey,
  AccountInfo,
} from "@solana/web3.js";
import { Program, BN, type IdlTypes } from "@coral-xyz/anchor";
import invariant from "invariant";
import {
  InitializeIntegratorParams,
  CreateGameParams,
  MakeMoveParams,
  GameInfo,
  GameAccountData,
  GameState,
  LegalMove,
  ChessGameError,
  ClaimWinningsParams,
  OfferDrawParams,
  RejectDrawParams,
  AcceptDrawParams,
  ForfeitParams,
  CancelParams,
  InitializeIntegratorIx,
  CreateGameIxs,
  CancelGameIxs,
  JoinGameParams,
  JoinGameIxs,
  MakeMoveIxs,
  ClaimWinningsIxs,
  OfferDrawIxs,
  RejectDrawIxs,
  AcceptDrawIxs,
  ForfeitIxs,
} from "./types";
import { ChessUtils } from "./utils";
import { Chess } from "./idl/chess";
import chessIdl from "./idl/chess.json";
import {
  getGameAccountPDA,
  getGameAuthorityPDA,
  getGameTokenVaultPDA,
  getIntegratorConfigPDA,
  getMoveHistoryPDA,
  getPlatformConfigPDA,
} from "./pda";
import { parseGameAccountData, parseMoveHistoryData } from "./parser";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  getAssociatedTokenAddressSync,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";

export class ChessGameSDK {
  private _connection: Connection;
  private _erConnection: Connection;
  private utils: ChessUtils;

  constructor(
    rpcUrl: string,
    erRpcUrl: string,
    commitment: Commitment = "confirmed"
  ) {
    this._connection = new Connection(rpcUrl, commitment);
    this._erConnection = new Connection(erRpcUrl, commitment);

    this.utils = new ChessUtils();
  }

  private getProgram(er: boolean = false) {
    const connection = er ? this._erConnection : this._connection;
    return new Program<Chess>(chessIdl as Chess, { connection });
  }

  /**
   * Initialize the chess game program (admin only)
   */
  async initializeIntegratorIx(
    params: InitializeIntegratorParams
  ): Promise<InitializeIntegratorIx> {
    const [integratorConfigPDA] = getIntegratorConfigPDA(params.integratorId);

    const instruction = await this.getProgram()
      .methods.initializeIntegrator(
        params.integratorId,
        params.feeBasisPoints,
        params.feeVault
      )
      .accountsPartial({
        integrator: params.integrator,
        integratorConfig: integratorConfigPDA,
        systemProgram: SystemProgram.programId,
      })
      .instruction();

    return {
      instruction,
      integratorConfigPDA,
    };
  }

  /**
   * Create a new chess game
   */
  async createGameIx(params: CreateGameParams): Promise<CreateGameIxs> {
    invariant(
      params.entryFee.gte(new BN(0)),
      "Entry fee must be a non-negative number"
    );

    const [integratorConfigPDA] = getIntegratorConfigPDA(params.integratorId);
    const integratorConfig = await this.getIntegratorConfigAccount(
      integratorConfigPDA
    );
    const gameId = integratorConfig.nextGameId.toNumber();

    const [gameAccountPDA] = getGameAccountPDA(
      integratorConfig.integratorId,
      gameId
    );

    const [gameAuthorityPda] = getGameAuthorityPDA();

    const [tokenVaultPDA] = getGameTokenVaultPDA(
      params.tokenMint,
      gameAccountPDA
    );
    const [moveHistoryPDA] = getMoveHistoryPDA(gameAccountPDA);

    const creatorTokenAccount = getAssociatedTokenAddressSync(
      params.tokenMint,
      params.creator,
      false,
      TOKEN_PROGRAM_ID
    );

    const instruction = await this.getProgram()
      .methods.createGame(
        params.entryFee,
        params.timeControl,
        params.ratedGame || false,
        params.allowDrawOffers !== false
      )
      .accountsPartial({
        creator: params.creator,
        integratorConfig: integratorConfigPDA,
        gameAuthority: gameAuthorityPda,
        gameAccount: gameAccountPDA,
        tokenMint: params.tokenMint,
        creatorTokenAccount,
        tokenVault: tokenVaultPDA,
        moveHistory: moveHistoryPDA,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .instruction();

    return {
      instruction,
      gameId,
      gameAccountAddress: gameAccountPDA,
    };
  }

  /**
   * Cancel a chess game
   */
  async cancelGameIx(params: CancelParams): Promise<CancelGameIxs> {
    const [integratorConfigPDA] = getIntegratorConfigPDA(params.integratorId);

    const [gameAccountPDA] = getGameAccountPDA(
      params.integratorId,
      params.gameId
    );

    const [gameAuthorityPDA] = getGameAuthorityPDA();

    const [tokenVaultPDA] = getGameTokenVaultPDA(
      params.tokenMint,
      gameAccountPDA
    );

    const playerTokenAccount = getAssociatedTokenAddressSync(
      params.tokenMint,
      params.creator,
      false,
      TOKEN_PROGRAM_ID
    );

    const instruction = await this.getProgram()
      .methods.cancelGame()
      .accountsPartial({
        creator: params.creator,
        integratorConfig: integratorConfigPDA,
        gameAuthority: gameAuthorityPDA,
        gameAccount: gameAccountPDA,
        tokenMint: params.tokenMint,
        tokenVault: tokenVaultPDA,
        playerTokenAccount,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .instruction();

    return {
      instruction,
      gameAccountAddress: gameAccountPDA,
    };
  }

  /**
   * Join an existing game
   */
  async joinGameIx(params: JoinGameParams): Promise<JoinGameIxs> {
    const [integratorConfigPDA] = getIntegratorConfigPDA(params.integratorId);
    const [gameAccountPDA] = getGameAccountPDA(
      params.integratorId,
      params.gameId
    );
    const [gameAuthorityPDA] = getGameAuthorityPDA();
    const [tokenVaultPDA] = getGameTokenVaultPDA(
      params.tokenMint,
      gameAccountPDA
    );
    const [moveHistoryPDA] = getMoveHistoryPDA(gameAccountPDA);

    const playerTokenAccount = getAssociatedTokenAddressSync(
      params.tokenMint,
      params.player,
      false,
      TOKEN_PROGRAM_ID
    );

    const instruction = await this.getProgram()
      .methods.joinGame()
      .accountsPartial({
        joiner: params.player,
        integratorConfig: integratorConfigPDA,
        gameAuthority: gameAuthorityPDA,
        gameAccount: gameAccountPDA,
        tokenMint: params.tokenMint,
        tokenVault: tokenVaultPDA,
        playerTokenAccount,
        moveHistory: moveHistoryPDA,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .instruction();

    return {
      instruction,
      gameAccountAddress: gameAccountPDA,
    };
  }

  /**
   * Make a move in a chess game
   */
  async makeMoveIx(params: MakeMoveParams): Promise<MakeMoveIxs> {
    const [gameAccountPDA] = getGameAccountPDA(
      params.integratorId,
      params.gameId
    );
    const [moveHistoryPDA] = getMoveHistoryPDA(gameAccountPDA);

    // Convert square notation to indices if needed
    const fromSquare =
      typeof params.fromSquare === "string"
        ? this.utils.squareToIndex(params.fromSquare)
        : params.fromSquare;

    const toSquare =
      typeof params.toSquare === "string"
        ? this.utils.squareToIndex(params.toSquare)
        : params.toSquare;

    const instruction = await this.getProgram()
      .methods.makeMove(
        fromSquare,
        toSquare,
        params.promotionPiece
          ? ({ [params.promotionPiece]: {} } as IdlTypes<Chess>["pieceType"])
          : null
      )
      .accountsPartial({
        player: params.player,
        gameAccount: gameAccountPDA,
        moveHistory: moveHistoryPDA,
      })
      .instruction();

    return {
      instruction,
    };
  }

  /**
   * Claim winnings from a chess game
   */
  async claimWinningsIx(
    params: ClaimWinningsParams
  ): Promise<ClaimWinningsIxs> {
    const [platformConfigPDA] = getPlatformConfigPDA();
    const [integratorConfigPDA] = getIntegratorConfigPDA(params.integratorId);
    const [gameAuthorityPDA] = getGameAuthorityPDA();
    const [gameAccountPDA] = getGameAccountPDA(
      params.integratorId,
      params.gameId
    );
    const [gameTokenVaultPDA] = getGameTokenVaultPDA(
      params.tokenMint,
      gameAccountPDA
    );

    const [platformConfig, integratorConfig] = await Promise.all([
      this.getProgram().account.platformConfig.fetch(platformConfigPDA),
      this.getIntegratorConfigAccount(integratorConfigPDA),
    ]);

    const platformTokenAccount = getAssociatedTokenAddressSync(
      params.tokenMint,
      platformConfig.feeVault,
      false,
      TOKEN_PROGRAM_ID
    );

    const integratorTokenAccount = getAssociatedTokenAddressSync(
      params.tokenMint,
      integratorConfig.feeVault,
      false,
      TOKEN_PROGRAM_ID
    );

    const playerTokenAccount = getAssociatedTokenAddressSync(
      params.tokenMint,
      params.player,
      false,
      TOKEN_PROGRAM_ID
    );

    const instruction = await this.getProgram()
      .methods.claimWinnings()
      .accountsPartial({
        claimer: params.player,
        platformConfig: platformConfigPDA,
        platformTokenAccount,
        integratorConfig: integratorConfigPDA,
        integratorTokenAccount,
        gameAuthority: gameAuthorityPDA,
        gameAccount: gameAccountPDA,
        tokenMint: params.tokenMint,
        tokenVault: gameTokenVaultPDA,
        playerTokenAccount,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .instruction();

    return {
      instruction,
      gameAccountAddress: gameAccountPDA,
    };
  }

  /**
   * Offer a draw in a chess game
   */
  async offerDrawIx(params: OfferDrawParams): Promise<OfferDrawIxs> {
    const [gameAccountPDA] = getGameAccountPDA(
      params.integratorId,
      params.gameId
    );

    const instruction = await this.getProgram()
      .methods.offerDraw()
      .accountsPartial({
        player: params.player,
        gameAccount: gameAccountPDA,
      })
      .instruction();

    return {
      instruction,
      gameAccountAddress: gameAccountPDA,
    };
  }

  /**
   * Reject a draw offer in a chess game
   */
  async rejectDrawIx(params: RejectDrawParams): Promise<RejectDrawIxs> {
    const [gameAccountPDA] = getGameAccountPDA(
      params.integratorId,
      params.gameId
    );

    const instruction = await this.getProgram()
      .methods.rejectDraw()
      .accountsPartial({
        player: params.player,
        gameAccount: gameAccountPDA,
      })
      .instruction();

    return {
      instruction,
      gameAccountAddress: gameAccountPDA,
    };
  }

  /**
   * Accept a draw offer in a chess game
   */
  async acceptDrawIx(params: AcceptDrawParams): Promise<AcceptDrawIxs> {
    const [gameAccountPDA] = getGameAccountPDA(
      params.integratorId,
      params.gameId
    );

    const instruction = await this.getProgram()
      .methods.acceptDraw()
      .accountsPartial({
        player: params.player,
        gameAccount: gameAccountPDA,
      })
      .instruction();

    return {
      instruction,
      gameAccountAddress: gameAccountPDA,
    };
  }

  /**
   * Forfeit a chess game
   */
  async forfeitGameIx(params: ForfeitParams): Promise<ForfeitIxs> {
    const [gameAccountPDA] = getGameAccountPDA(
      params.integratorId,
      params.gameId
    );

    const instruction = await this.getProgram()
      .methods.forfeitGame()
      .accountsPartial({
        player: params.player,
        gameAccount: gameAccountPDA,
      })
      .instruction();

    return {
      instruction,
      gameAccountAddress: gameAccountPDA,
    };
  }

  /**
   * Fetch integrator config account data
   */
  async getIntegratorConfigAccount(integratorConfigPDA: PublicKey) {
    // const [integratorConfigPDA] = getIntegratorConfigPDA(integratorId);
    return await this.getProgram().account.integratorConfig.fetch(
      integratorConfigPDA
    );
  }

  /**
   * Get game account data
   */
  async getGameAccount(
    integratorId: PublicKey,
    gameId: number,
    er: boolean = false
  ): Promise<GameAccountData | null> {
    const [gameAccountPDA] = getGameAccountPDA(integratorId, gameId);
    const data = await this.getProgram(er).account.gameAccount.fetch(
      gameAccountPDA
    );

    return parseGameAccountData(data);
  }

  /**
   * Decode game account data from raw account info
   * @param accountInfo 
   * @param er 
   * @returns 
   */
  async decodeGameAccount(
    accountInfo: AccountInfo<Buffer>,
    er: boolean = false
  ): Promise<GameAccountData | null> {
    const decoded = await this.getProgram(
      er
    ).account.gameAccount.coder.accounts.decode(
      "gameAccount",
      accountInfo.data
    );

    return parseGameAccountData(decoded);
  }

  /**
   * Get complete game information
   */
  async getGameInfo(
    integratorId: PublicKey,
    gameId: number,
    er: boolean = false
  ): Promise<GameInfo | null> {
    const [gameAccountPDA] = getGameAccountPDA(integratorId, gameId);
    const [moveHistoryPDA] = getMoveHistoryPDA(gameAccountPDA);

    const [gameData, moveHistoryData] = await Promise.all([
      this.getProgram(er).account.gameAccount.fetch(gameAccountPDA),
      this.getProgram(er).account.moveHistory.fetch(moveHistoryPDA),
    ]);

    return {
      gameAccount: gameAccountPDA,
      gameData: parseGameAccountData(gameData),
      moveHistoryData: parseMoveHistoryData(moveHistoryData),
    };
  }

  /**
   * Get games by filter
   */
  async getGames(
    filters?: Buffer | GetProgramAccountsFilter[],
    er: boolean = false
  ): Promise<GameAccountData[]> {
    try {
      const allGames = await this.getProgram(er).account.gameAccount.all(
        filters
      );
      return allGames.map((pAccount) => parseGameAccountData(pAccount.account));
    } catch (error) {
      console.error("Error fetching games:", error);
      return [];
    }
  }

  /**
   * Get current game state for chess engine
   */
  async getGameState(
    integratorId: PublicKey,
    gameId: number,
    er: boolean = false
  ): Promise<GameState | null> {
    try {
      const gameData = await this.getGameAccount(integratorId, gameId, er);
      if (!gameData) return null;

      return this.utils.parseGameState(gameData);
    } catch (error) {
      throw new ChessGameError(
        "Failed to get game state",
        "PARSE_ERROR",
        error
      );
    }
  }

  /**
   * Get legal moves for current position
   */
  async getLegalMoves(
    integratorId: PublicKey,
    gameId: number,
    square?: number,
    er: boolean = false
  ): Promise<LegalMove[]> {
    try {
      const gameData = await this.getGameAccount(integratorId, gameId, er);
      if (!gameData) return [];

      return this.utils.getLegalMoves(
        gameData.boardState,
        gameData.currentTurn,
        gameData.castlingRights,
        gameData.enPassantSquare,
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
}
