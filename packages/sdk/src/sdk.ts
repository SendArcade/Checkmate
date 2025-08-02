import invariant from "invariant";
import {
  InitializeIntegratorParams,
  CreateGameParams,
  MakeMoveParams,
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
import {
  delegateBufferPdaFromDelegatedAccountAndOwnerProgram,
  delegationMetadataPdaFromDelegatedAccount,
  delegationRecordPdaFromDelegatedAccount,
  getGameAccountPDA,
  getGameAuthorityPDA,
  getGameTokenVaultPDA,
  getIntegratorConfigPDA,
  getMoveHistoryPDA,
  getPlatformConfigPDA,
} from "./pda";

import {
  getInitializeIntegratorInstruction,
  fetchIntegratorConfig,
  getCreateGameInstruction,
  getCancelGameInstruction,
  getJoinGameInstruction,
  CHESS_PROGRAM_ADDRESS,
  getMakeMoveInstruction,
  fetchPlatformConfig,
  getClaimWinningsInstruction,
  getOfferDrawInstruction,
  getRejectDrawInstruction,
  getAcceptDrawInstruction,
  getForfeitGameInstruction,
} from "./generated";
import {
  ASSOCIATED_TOKEN_PROGRAM_ADDRESS,
  findAssociatedTokenPda,
  TOKEN_PROGRAM_ADDRESS,
} from "@solana-program/token";
import { DELEGATION_PROGRAM_ADDRESS } from "./constants";
import { none, some } from "@solana/kit";

export class ChessGameSDK {
  private utils: ChessUtils;

  constructor() {
    this.utils = new ChessUtils();
  }

  /**
   * Initialize the chess game program (admin only)
   */
  async initializeIntegratorIx(
    params: InitializeIntegratorParams
  ): Promise<InitializeIntegratorIx> {
    const [integratorConfigPDA] = await getIntegratorConfigPDA(
      params.integratorId
    );

    const instruction = getInitializeIntegratorInstruction({
      integrator: params.integrator,
      integratorConfig: integratorConfigPDA,
      integratorId: params.integratorId,
      feeBasisPoints: params.feeBasisPoints,
      feeVault: params.feeVault,
    });

    return {
      instruction,
      integratorConfigPDA,
    };
  }

  /**
   * Create a new chess game
   */
  async createGameIx(params: CreateGameParams): Promise<CreateGameIxs> {
    invariant(params.entryFee >= 0, "Entry fee must be a non-negative number");

    const [integratorConfigPDA] = await getIntegratorConfigPDA(
      params.integratorId
    );

    const integratorConfig = await fetchIntegratorConfig(
      params.rpc,
      integratorConfigPDA
    );

    const gameId = integratorConfig.data.nextGameId;

    const [gameAccountPDA] = await getGameAccountPDA(
      integratorConfig.data.integratorId,
      gameId
    );

    const [gameAuthorityPda] = await getGameAuthorityPDA();

    const [tokenVaultPDA] = await getGameTokenVaultPDA(
      params.tokenMint,
      gameAccountPDA
    );
    const [moveHistoryPDA] = await getMoveHistoryPDA(gameAccountPDA);

    const [creatorTokenAccount] = await findAssociatedTokenPda({
      owner: params.creator.address,
      mint: params.tokenMint,
      tokenProgram: TOKEN_PROGRAM_ADDRESS,
    });

    const instruction = getCreateGameInstruction({
      creator: params.creator,
      integratorConfig: integratorConfigPDA,
      gameAuthority: gameAuthorityPda,
      gameAccount: gameAccountPDA,
      tokenMint: params.tokenMint,
      tokenVault: tokenVaultPDA,
      creatorTokenAccount,
      moveHistory: moveHistoryPDA,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ADDRESS,
      tokenProgram: TOKEN_PROGRAM_ADDRESS,
      entryFee: params.entryFee,
      timeControl: params.timeControl,
      ratedGame: params.ratedGame || false,
      allowDrawOffers: params.allowDrawOffers !== false,
    });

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
    const [integratorConfigPDA] = await getIntegratorConfigPDA(
      params.integratorId
    );

    const [gameAccountPDA] = await getGameAccountPDA(
      params.integratorId,
      params.gameId
    );

    const [gameAuthorityPDA] = await getGameAuthorityPDA();

    const [tokenVaultPDA] = await getGameTokenVaultPDA(
      params.tokenMint,
      gameAccountPDA
    );

    const [playerTokenAccount] = await findAssociatedTokenPda({
      owner: params.creator.address,
      mint: params.tokenMint,
      tokenProgram: TOKEN_PROGRAM_ADDRESS,
    });

    const instruction = getCancelGameInstruction({
      creator: params.creator,
      integratorConfig: integratorConfigPDA,
      gameAuthority: gameAuthorityPDA,
      gameAccount: gameAccountPDA,
      tokenMint: params.tokenMint,
      tokenVault: tokenVaultPDA,
      playerTokenAccount,
      tokenProgram: TOKEN_PROGRAM_ADDRESS,
    });

    return {
      instruction,
      gameAccountAddress: gameAccountPDA,
    };
  }

  /**
   * Join an existing game
   */
  async joinGameIx(params: JoinGameParams): Promise<JoinGameIxs> {
    const [integratorConfigPDA] = await getIntegratorConfigPDA(
      params.integratorId
    );
    const [gameAccountPDA] = await getGameAccountPDA(
      params.integratorId,
      params.gameId
    );
    const [gameAuthorityPDA] = await getGameAuthorityPDA();
    const [tokenVaultPDA] = await getGameTokenVaultPDA(
      params.tokenMint,
      gameAccountPDA
    );
    const [moveHistoryPDA] = await getMoveHistoryPDA(gameAccountPDA);

    const [playerTokenAccount] = await findAssociatedTokenPda({
      owner: params.player.address,
      mint: params.tokenMint,
      tokenProgram: TOKEN_PROGRAM_ADDRESS,
    });

    const [bufferGameAccount] =
      await delegateBufferPdaFromDelegatedAccountAndOwnerProgram(
        gameAccountPDA,
        CHESS_PROGRAM_ADDRESS
      );

    const [delegationRecordGameAccount] =
      await delegationRecordPdaFromDelegatedAccount(gameAccountPDA);

    const [delegationMetadataGameAccount] =
      await delegationMetadataPdaFromDelegatedAccount(gameAccountPDA);

    const [bufferMoveHistory] =
      await delegateBufferPdaFromDelegatedAccountAndOwnerProgram(
        moveHistoryPDA,
        CHESS_PROGRAM_ADDRESS
      );

    const [delegationRecordMoveHistory] =
      await delegationRecordPdaFromDelegatedAccount(moveHistoryPDA);

    const [delegationMetadataMoveHistory] =
      await delegationMetadataPdaFromDelegatedAccount(moveHistoryPDA);

    const instruction = getJoinGameInstruction({
      joiner: params.player,
      integratorConfig: integratorConfigPDA,
      gameAuthority: gameAuthorityPDA,
      bufferGameAccount,
      delegationRecordGameAccount,
      delegationMetadataGameAccount,
      gameAccount: gameAccountPDA,
      tokenMint: params.tokenMint,
      tokenVault: tokenVaultPDA,
      playerTokenAccount,
      bufferMoveHistory,
      delegationRecordMoveHistory,
      delegationMetadataMoveHistory,
      moveHistory: moveHistoryPDA,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ADDRESS,
      tokenProgram: TOKEN_PROGRAM_ADDRESS,
      ownerProgram: CHESS_PROGRAM_ADDRESS,
      delegationProgram: DELEGATION_PROGRAM_ADDRESS,
    });

    return {
      instruction,
      gameAccountAddress: gameAccountPDA,
    };
  }

  /**
   * Make a move in a chess game
   */
  async makeMoveIx(params: MakeMoveParams): Promise<MakeMoveIxs> {
    const [gameAccountPDA] = await getGameAccountPDA(
      params.integratorId,
      params.gameId
    );
    const [moveHistoryPDA] = await getMoveHistoryPDA(gameAccountPDA);

    // Convert square notation to indices if needed
    const fromSquare =
      typeof params.fromSquare === "string"
        ? this.utils.squareToIndex(params.fromSquare)
        : params.fromSquare;

    const toSquare =
      typeof params.toSquare === "string"
        ? this.utils.squareToIndex(params.toSquare)
        : params.toSquare;

    const instruction = getMakeMoveInstruction({
      player: params.player,
      gameAccount: gameAccountPDA,
      moveHistory: moveHistoryPDA,
      fromSquare,
      toSquare,
      promotionPiece: params.promotionPiece
        ? some(params.promotionPiece)
        : none(),
    });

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
    const [platformConfigPDA] = await getPlatformConfigPDA();
    const [integratorConfigPDA] = await getIntegratorConfigPDA(
      params.integratorId
    );
    const [gameAuthorityPDA] = await getGameAuthorityPDA();
    const [gameAccountPDA] = await getGameAccountPDA(
      params.integratorId,
      params.gameId
    );
    const [gameTokenVaultPDA] = await getGameTokenVaultPDA(
      params.tokenMint,
      gameAccountPDA
    );

    const [platformConfig, integratorConfig] = await Promise.all([
      // this.getProgram().account.platformConfig.fetch(platformConfigPDA),
      fetchPlatformConfig(params.rpc, platformConfigPDA),
      fetchIntegratorConfig(params.rpc, integratorConfigPDA),
      // this.getIntegratorConfigAccount(integratorConfigPDA),
    ]);

    // const platformTokenAccount = getAssociatedTokenAddressSync(
    //   params.tokenMint,
    //   platformConfig.feeVault,
    //   false,
    //   TOKEN_PROGRAM_ID
    // );

    const [platformTokenAccount] = await findAssociatedTokenPda({
      owner: platformConfig.data.feeVault,
      mint: params.tokenMint,
      tokenProgram: TOKEN_PROGRAM_ADDRESS,
    });

    // const integratorTokenAccount = getAssociatedTokenAddressSync(
    //   params.tokenMint,
    //   integratorConfig.feeVault,
    //   false,
    //   TOKEN_PROGRAM_ID
    // );

    const [integratorTokenAccount] = await findAssociatedTokenPda({
      owner: integratorConfig.data.feeVault,
      mint: params.tokenMint,
      tokenProgram: TOKEN_PROGRAM_ADDRESS,
    });

    // const playerTokenAccount = getAssociatedTokenAddressSync(
    //   params.tokenMint,
    //   params.player,
    //   false,
    //   TOKEN_PROGRAM_ID
    // );

    const [playerTokenAccount] = await findAssociatedTokenPda({
      owner: params.player.address,
      mint: params.tokenMint,
      tokenProgram: TOKEN_PROGRAM_ADDRESS,
    });

    // const instruction = await this.getProgram()
    //   .methods.claimWinnings()
    //   .accountsPartial({
    //     claimer: params.player,
    //     platformConfig: platformConfigPDA,
    //     platformTokenAccount,
    //     integratorConfig: integratorConfigPDA,
    //     integratorTokenAccount,
    //     gameAuthority: gameAuthorityPDA,
    //     gameAccount: gameAccountPDA,
    //     tokenMint: params.tokenMint,
    //     tokenVault: gameTokenVaultPDA,
    //     playerTokenAccount,
    //     associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
    //     tokenProgram: TOKEN_PROGRAM_ID,
    //     systemProgram: SystemProgram.programId,
    //   })
    //   .instruction();

    const instruction = getClaimWinningsInstruction({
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
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ADDRESS,
      tokenProgram: TOKEN_PROGRAM_ADDRESS,
    });

    return {
      instruction,
      gameAccountAddress: gameAccountPDA,
    };
  }

  /**
   * Offer a draw in a chess game
   */
  async offerDrawIx(params: OfferDrawParams): Promise<OfferDrawIxs> {
    const [gameAccountPDA] = await getGameAccountPDA(
      params.integratorId,
      params.gameId
    );

    const instruction = getOfferDrawInstruction({
      player: params.player,
      gameAccount: gameAccountPDA,
    });

    return {
      instruction,
      gameAccountAddress: gameAccountPDA,
    };
  }

  /**
   * Reject a draw offer in a chess game
   */
  async rejectDrawIx(params: RejectDrawParams): Promise<RejectDrawIxs> {
    const [gameAccountPDA] = await getGameAccountPDA(
      params.integratorId,
      params.gameId
    );

    const instruction = getRejectDrawInstruction({
      player: params.player,
      gameAccount: gameAccountPDA,
    });

    return {
      instruction,
      gameAccountAddress: gameAccountPDA,
    };
  }

  /**
   * Accept a draw offer in a chess game
   */
  async acceptDrawIx(params: AcceptDrawParams): Promise<AcceptDrawIxs> {
    const [gameAccountPDA] = await getGameAccountPDA(
      params.integratorId,
      params.gameId
    );

    const instruction = getAcceptDrawInstruction({
      player: params.player,
      gameAccount: gameAccountPDA,
    });

    return {
      instruction,
      gameAccountAddress: gameAccountPDA,
    };
  }

  /**
   * Forfeit a chess game
   */
  async forfeitGameIx(params: ForfeitParams): Promise<ForfeitIxs> {
    const [gameAccountPDA] = await getGameAccountPDA(
      params.integratorId,
      params.gameId
    );

    const instruction = getForfeitGameInstruction({
      player: params.player,
      gameAccount: gameAccountPDA,
    });

    return {
      instruction,
      gameAccountAddress: gameAccountPDA,
    };
  }
}
