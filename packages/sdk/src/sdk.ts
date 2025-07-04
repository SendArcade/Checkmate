import {
  Connection,
  SystemProgram,
  GetProgramAccountsFilter,
  Commitment,
} from "@solana/web3.js";
import { Program, BN, type IdlTypes } from "@coral-xyz/anchor";
import invariant from "invariant";
import {
  CreateGameParams,
  MakeMoveParams,
  GameInfo,
  GameAccountData,
  GameEscrowData,
  GameRegistryData,
  GameState,
  LegalMove,
  ChessGameError,
  ClaimWinningsParams,
  OfferDrawParams,
  RejectDrawParams,
  AcceptDrawParams,
  ForfeitParams,
  CancelParams,
  InitializeProgramIx,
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
  InitializeProgramParams,
} from "./types";
import { ChessUtils } from "./utils";
import { Chess } from "./idl/chess";
import chessIdl from "./idl/chess.json";
import {
  getGameAccountPDA,
  getGameEscrowPDA,
  getGameRegistryPDA,
  getMoveHistoryPDA,
} from "./pda";
import {
  parseGameAccountData,
  parseGameEscrowData,
  parseMoveHistoryData,
} from "./parser";

export class ChessGameSDK {
  private _connection: Connection;
  private _erConnection: Connection;
  // private program: Program<Chess>;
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
  async initializeProgramIx(
    params: InitializeProgramParams
  ): Promise<InitializeProgramIx> {
    const [gameRegistryPDA] = getGameRegistryPDA();

    const instruction = await this.getProgram()
      .methods.initialize()
      .accountsPartial({
        authority: params.admin,
        gameRegistry: gameRegistryPDA,
        systemProgram: SystemProgram.programId,
      })
      .instruction();

    return {
      instruction,
      gameRegistryAddress: gameRegistryPDA,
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

    const registry = await this.getGameRegistry();
    const gameId = registry.nextGameId;

    const [gameRegistryPDA] = getGameRegistryPDA();
    const [gameAccountPDA] = getGameAccountPDA(gameId);
    const [gameEscrowPDA] = getGameEscrowPDA(gameAccountPDA);
    const [moveHistoryPDA] = getMoveHistoryPDA(gameAccountPDA);

    const instruction = await this.getProgram()
      .methods.createGame(
        params.entryFee,
        params.timeControl,
        params.ratedGame || false,
        params.allowDrawOffers !== false
      )
      .accountsPartial({
        creator: params.creator,
        gameRegistry: gameRegistryPDA,
        gameAccount: gameAccountPDA,
        gameEscrow: gameEscrowPDA,
        moveHistory: moveHistoryPDA,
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
    const [gameAccountPDA] = getGameAccountPDA(params.gameId);

    const instruction = await this.getProgram()
      .methods.cancelGame()
      .accountsPartial({
        creator: params.creator,
        gameAccount: gameAccountPDA,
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
    const [gameRegistryPDA] = getGameRegistryPDA();
    const [gameAccountPDA] = getGameAccountPDA(params.gameId);
    const [gameEscrowPDA] = getGameEscrowPDA(gameAccountPDA);
    const [moveHistoryPDA] = getMoveHistoryPDA(gameAccountPDA);

    const instruction = await this.getProgram()
      .methods.joinGame()
      .accountsPartial({
        joiner: params.player,
        gameRegistry: gameRegistryPDA,
        gameAccount: gameAccountPDA,
        gameEscrow: gameEscrowPDA,
        moveHistory: moveHistoryPDA,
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
    const [gameAccountPDA] = getGameAccountPDA(params.gameId);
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
    const [gameRegistryPDA] = getGameRegistryPDA();
    const [gameAccountPDA] = getGameAccountPDA(params.gameId);
    const [gameEscrowPDA] = getGameEscrowPDA(gameAccountPDA);

    const instruction = await this.getProgram()
      .methods.claimWinnings()
      .accountsPartial({
        claimer: params.player,
        gameAccount: gameAccountPDA,
        gameRegistry: gameRegistryPDA,
        gameEscrow: gameEscrowPDA,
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
    const [gameAccountPDA] = getGameAccountPDA(params.gameId);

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
    const [gameAccountPDA] = getGameAccountPDA(params.gameId);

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
    const [gameAccountPDA] = getGameAccountPDA(params.gameId);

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
    const [gameAccountPDA] = getGameAccountPDA(params.gameId);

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
   * Get game registry data
   */
  async getGameRegistry(er: boolean = false): Promise<GameRegistryData> {
    const [gameRegistryPDA] = getGameRegistryPDA();
    const data = await this.getProgram(er).account.gameRegistry.fetch(
      gameRegistryPDA
    );

    return {
      totalGamesCreated: data.totalGamesCreated.toNumber(),
      activeGamesCount: data.activeGamesCount,
      totalVolume: data.totalVolume.toNumber(),
      platformFeesCollected: data.platformFeesCollected.toNumber(),
      nextGameId: data.nextGameId.toNumber(),
      registryBump: data.registryBump,
    };
  }

  /**
   * Get game account data
   */
  async getGameAccount(
    gameId: number,
    er: boolean = false
  ): Promise<GameAccountData | null> {
    const [gameAccountPDA] = getGameAccountPDA(gameId);
    const data = await this.getProgram(er).account.gameAccount.fetch(
      gameAccountPDA
    );

    return parseGameAccountData(data);
  }

  /**
   * Get complete game information
   */
  async getGameInfo(
    gameId: number,
    er: boolean = false
  ): Promise<GameInfo | null> {
    const [gameAccountPDA] = getGameAccountPDA(gameId);
    const [gameEscrowPDA] = getGameEscrowPDA(gameAccountPDA);
    const [moveHistoryPDA] = getMoveHistoryPDA(gameAccountPDA);

    const [gameData, escrowData, moveHistoryData] = await Promise.all([
      this.getProgram(er).account.gameAccount.fetch(gameAccountPDA),
      this.getProgram(er).account.gameEscrow.fetch(gameEscrowPDA),
      this.getProgram(er).account.moveHistory.fetch(moveHistoryPDA),
    ]);

    return {
      gameAccount: gameAccountPDA,
      gameData: parseGameAccountData(gameData),
      escrowData: parseGameEscrowData(escrowData),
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
    const allGames = await this.getProgram(er).account.gameAccount.all(filters);

    return allGames.map((pAccount) => parseGameAccountData(pAccount.account));
  }

  /**
   * Get current game state for chess engine
   */
  async getGameState(
    gameId: number,
    er: boolean = false
  ): Promise<GameState | null> {
    try {
      const gameData = await this.getGameAccount(gameId, er);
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
   * Get escrow data for a game
   */
  async getGameEscrowData(
    gameId: number,
    er: boolean = false
  ): Promise<GameEscrowData | null> {
    const [gameAccountPDA] = getGameAccountPDA(gameId);
    const [gameEscrowPDA] = getGameEscrowPDA(gameAccountPDA);

    const data = await this.getProgram(er).account.gameEscrow.fetch(
      gameEscrowPDA
    );

    if (!data) return null;

    return parseGameEscrowData(data);
  }

  /**
   * Get legal moves for current position
   */
  async getLegalMoves(
    gameId: number,
    square?: number,
    er: boolean = false
  ): Promise<LegalMove[]> {
    try {
      const gameData = await this.getGameAccount(gameId, er);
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
