import {
  Connection,
  SystemProgram,
  GetProgramAccountsFilter,
} from "@solana/web3.js";
import { Program, AnchorProvider, BN } from "@coral-xyz/anchor";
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
} from "./types";
import { ChessUtils } from "./utils";
import { Chess } from "./idl/chess";
import chessIdl from "./idl/chess.json";
import { AnchorWallet } from "@solana/wallet-adapter-react";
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
  // private connection: Connection;
  private program: Program<Chess>;
  // private provider: AnchorProvider;
  private wallet: AnchorWallet;
  private utils: ChessUtils;

  constructor(connection: Connection) {
    this.program = new Program(chessIdl as Chess, {
      connection: connection,
    });

    this.utils = new ChessUtils();
  }

  /**
   * Get program for specified endpoint
   */
  private getProgram(er: boolean = false): Program<Chess> {
    const connection = new Connection(
      er
        ? process.env.NEXT_PUBLIC_ER_RPC_URL!
        : process.env.NEXT_PUBLIC_RPC_URL!,
      "confirmed"
    );

    const provider = new AnchorProvider(connection, this.wallet, {
      commitment: "confirmed",
      preflightCommitment: "confirmed",
    });

    return new Program(chessIdl, provider);
  }

  /**
   * Initialize the chess game program (admin only)
   */
  async initializeProgramIx(): Promise<InitializeProgramIx> {
    const [gameRegistryPDA] = getGameRegistryPDA();

    const instruction = await this.getProgram()
      .methods.initialize()
      .accountsPartial({
        authority: this.wallet.publicKey,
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
        creator: this.wallet.publicKey,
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
        creator: this.wallet.publicKey,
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
        joiner: this.wallet.publicKey,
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
        null // params.promotionPiece ? { [params.promotionPiece]: {} } : null
      )
      .accountsPartial({
        player: this.wallet.publicKey,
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
        claimer: this.wallet.publicKey,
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

    const instruction = await this.getProgram(true)
      .methods.offerDraw()
      .accountsPartial({
        player: this.wallet.publicKey,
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

    const instruction = await this.getProgram(true)
      .methods.rejectDraw()
      .accountsPartial({
        player: this.wallet.publicKey,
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

    const instruction = await this.getProgram(true)
      .methods.acceptDraw()
      .accountsPartial({
        player: this.wallet.publicKey,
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

    const instruction = await this.getProgram(true)
      .methods.forfeitGame()
      .accountsPartial({
        player: this.wallet.publicKey,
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
  async getGameRegistry(): Promise<GameRegistryData> {
    const [gameRegistryPDA] = getGameRegistryPDA();
    const data = await this.getProgram().account.gameRegistry.fetch(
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
  async getGameAccount(gameId: number): Promise<GameAccountData | null> {
    const [gameAccountPDA] = getGameAccountPDA(gameId);
    const data = await this.getProgram().account.gameAccount.fetch(
      gameAccountPDA
    );

    return parseGameAccountData(data);
  }

  /**
   * Get complete game information
   */
  async getGameInfo(gameId: number): Promise<GameInfo | null> {
    const [gameAccountPDA] = getGameAccountPDA(gameId);
    const [gameEscrowPDA] = getGameEscrowPDA(gameAccountPDA);
    const [moveHistoryPDA] = getMoveHistoryPDA(gameAccountPDA);

    const [gameData, escrowData, moveHistoryData] = await Promise.all([
      this.program.account.gameAccount.fetch(gameAccountPDA),
      this.program.account.gameEscrow.fetch(gameEscrowPDA),
      this.program.account.moveHistory.fetch(moveHistoryPDA),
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
    filters?: Buffer | GetProgramAccountsFilter[]
  ): Promise<GameAccountData[]> {
    const allGames = await this.getProgram().account.gameAccount.all(filters);

    return allGames.map((pAccount) => parseGameAccountData(pAccount.account));
  }

  /**
   * Get current game state for chess engine
   */
  async getGameState(gameId: number): Promise<GameState | null> {
    try {
      const gameData = await this.getGameAccount(gameId);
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
  async getGameEscrowData(gameId: number): Promise<GameEscrowData | null> {
    const [gameAccountPDA] = getGameAccountPDA(gameId);
    const [gameEscrowPDA] = getGameEscrowPDA(gameAccountPDA);

    const data = await this.getProgram().account.gameEscrow.fetch(
      gameEscrowPDA
    );

    if (!data) return null;

    return parseGameEscrowData(data);
  }

  /**
   * Get legal moves for current position
   */
  async getLegalMoves(gameId: number, square?: number): Promise<LegalMove[]> {
    try {
      const gameData = await this.getGameAccount(gameId);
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
