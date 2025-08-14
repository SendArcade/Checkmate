import { db } from '../db/client';
import {
  games,
  integratorConfigs,
  platformConfigs,
  moveHistories,
  players,
  GameStatus,
  PlayerColor,
  GameResult,
} from '../db/schema';
import { logger } from '../utils/logger';
import {
  GameAccount,
  decodeGameAccount,
  IntegratorConfig,
  decodeIntegratorConfig,
  PlatformConfig,
  decodePlatformConfig,
  MoveHistory,
  decodeMoveHistory,
  GameStatus as GameStatusEnum,
  PlayerColor as PlayerColorEnum,
  GameResult as GameResultEnum,
  SpecialMove,
  CastlingRights,
} from '@/generated';
import {
  AccountInfoBase,
  AccountInfoWithBase64EncodedData,
  EncodedAccount,
  getBase64Encoder,
  isSome,
} from '@solana/kit';
import { eq, sql } from 'drizzle-orm';

export class AccountProcessor {
  constructor() {}

  /**
   * Processes an account based on its type
   */
  async processAccount(
    accountPubkey: string,
    accountType: string,
    accountData: AccountInfoBase & AccountInfoWithBase64EncodedData,
    slot: number,
    signature: string | null,
  ) {
    try {
      logger.info(`Processing ${accountType} account`, { accountPubkey });

      // Deserialize the account data based on its type
      switch (accountType) {
        case 'game':
          const gameAccount = this.deserializeGameAccount(
            accountPubkey,
            accountData,
          );
          await this.saveGameAccount(
            accountPubkey,
            gameAccount,
            slot,
            signature,
          );
          break;
        case 'move_history':
          const moveHistoryAccount = this.deserializeMoveHistoryAccount(
            accountPubkey,
            accountData,
          );
          await this.saveMoveHistoryAccount(
            accountPubkey,
            moveHistoryAccount,
            slot,
            signature,
          );
          break;
        case 'integrator_config':
          const integratorConfig = this.deserializeIntegratorConfig(
            accountPubkey,
            accountData,
          );
          await this.saveIntegratorConfig(
            accountPubkey,
            integratorConfig,
            slot,
            signature,
          );
          break;
        case 'platform_config':
          const platformConfig = this.deserializePlatformConfig(
            accountPubkey,
            accountData,
          );
          await this.savePlatformConfig(
            accountPubkey,
            platformConfig,
            slot,
            signature,
          );
          break;
        default:
          logger.warn(`Unknown account type: ${accountType}`, {
            accountPubkey,
          });
      }

      logger.info(`Successfully processed ${accountType} account`, {
        accountPubkey,
      });
    } catch (error) {
      console.error(error);
      logger.error(`Error processing ${accountType} account`, {
        accountPubkey,
        error,
      });
      throw error;
    }
  }

  /**
   * Deserializes a game account
   */
  private deserializeGameAccount(
    pubkey: string,
    data: AccountInfoBase & AccountInfoWithBase64EncodedData,
  ): GameAccount {
    try {
      const encodedAccount = {
        executable: data.executable,
        lamports: data.lamports,
        programAddress: data.owner,
        space: data.space,
        address: pubkey,
        data: getBase64Encoder().encode(data.data[0]),
      } as EncodedAccount;

      const decoded = decodeGameAccount(encodedAccount);

      return decoded.data;
    } catch (error) {
      logger.error('Error deserializing game account', { pubkey, error });
      throw error;
    }
  }

  /**
   * Maps the game status enum to a string
   */
  private mapGameStatus(status: GameStatusEnum): GameStatus {
    const statusMap: Record<GameStatusEnum, GameStatus> = {
      [GameStatusEnum.WaitingForPlayer]: 'WaitingForPlayer',
      [GameStatusEnum.InProgress]: 'InProgress',
      [GameStatusEnum.Finished]: 'Finished',
      [GameStatusEnum.Cancelled]: 'Cancelled',
      [GameStatusEnum.Disputed]: 'Disputed',
      [GameStatusEnum.TimedOut]: 'TimedOut',
    };

    return statusMap[status] || 'WaitingForPlayer';
  }

  /**
   * Maps the player color enum to a string
   */
  private mapPlayerColor(color: PlayerColorEnum): PlayerColor {
    const colorMap: Record<PlayerColorEnum, PlayerColor> = {
      [PlayerColorEnum.White]: 'White',
      [PlayerColorEnum.Black]: 'Black',
    };

    return colorMap[color] || 'White';
  }

  /**
   * Maps the game result enum to a string
   */
  private mapGameResult(result: GameResultEnum): GameResult {
    const resultMap: Record<GameResultEnum, GameResult> = {
      [GameResultEnum.None]: 'None',
      [GameResultEnum.Checkmate]: 'Checkmate',
      [GameResultEnum.Stalemate]: 'Stalemate',
      [GameResultEnum.Resignation]: 'Resignation',
      [GameResultEnum.TimeOut]: 'TimeOut',
      [GameResultEnum.FiftyMoveRule]: 'FiftyMoveRule',
      [GameResultEnum.InsufficientMaterial]: 'InsufficientMaterial',
      [GameResultEnum.ThreefoldRepetition]: 'ThreefoldRepetition',
      [GameResultEnum.DrawByAgreement]: 'DrawByAgreement',
      [GameResultEnum.Abandoned]: 'Abandoned',
    };

    return resultMap[result] || 'None';
  }

  /**
   * Maps the special move enum to a string
   */
  private mapSpecialMove(specialMove: SpecialMove): string {
    const specialMoveMap = {
      [SpecialMove.None]: 'none',
      [SpecialMove.Castling]: 'castling',
      [SpecialMove.EnPassant]: 'en_passant',
      [SpecialMove.Promotion]: 'promotion',
    };

    return specialMoveMap[specialMove] || 'none';
  }

  /**
   * Deserializes a move history account
   */
  private deserializeMoveHistoryAccount(
    pubkey: string,
    data: AccountInfoBase & AccountInfoWithBase64EncodedData,
  ): MoveHistory {
    try {
      const encodedAccount = {
        executable: data.executable,
        lamports: data.lamports,
        programAddress: data.owner,
        space: data.space,
        address: pubkey,
        data: getBase64Encoder().encode(data.data[0]),
      } as EncodedAccount;

      const decoded = decodeMoveHistory(encodedAccount);

      return decoded.data;
    } catch (error) {
      logger.error('Error deserializing move history account', {
        pubkey,
        error,
      });
      throw error;
    }
  }

  /**
   * Deserializes an integrator config account
   */
  private deserializeIntegratorConfig(
    pubkey: string,
    data: AccountInfoBase & AccountInfoWithBase64EncodedData,
  ): IntegratorConfig {
    try {
      const encodedAccount = {
        executable: data.executable,
        lamports: data.lamports,
        programAddress: data.owner,
        space: data.space,
        address: pubkey,
        data: getBase64Encoder().encode(data.data[0]),
      } as EncodedAccount;

      const decoded = decodeIntegratorConfig(encodedAccount);

      return decoded.data;
    } catch (error) {
      logger.error('Error deserializing integrator config account', {
        pubkey,
        error,
      });
      throw error;
    }
  }

  /**
   * Deserializes a platform config account
   */
  private deserializePlatformConfig(
    pubkey: string,
    data: AccountInfoBase & AccountInfoWithBase64EncodedData,
  ): PlatformConfig {
    try {
      const encodedAccount = {
        executable: data.executable,
        lamports: data.lamports,
        programAddress: data.owner,
        space: data.space,
        address: pubkey,
        data: getBase64Encoder().encode(data.data[0]),
      } as EncodedAccount;

      const decoded = decodePlatformConfig(encodedAccount);

      return decoded.data;
    } catch (error) {
      logger.error('Error deserializing platform config account', {
        pubkey,
        error,
      });
      throw error;
    }
  }

  /**
   * Saves a game account to the database
   */
  private async saveGameAccount(
    pubkey: string,
    gameAccount: GameAccount,
    slot: number,
    signature: string | null,
  ) {
    try {
      await db.transaction(async (tx) => {
        const existingGame = await tx.query.games.findFirst({
          where: eq(games.pubkey, pubkey),
        });

        const isNewGame = !existingGame;

        const boardStateJson = Array.from(gameAccount.boardState);

        const castlingRightsJson: CastlingRights = {
          whiteKingside: gameAccount.castlingRights.whiteKingside,
          whiteQueenside: gameAccount.castlingRights.whiteQueenside,
          blackKingside: gameAccount.castlingRights.blackKingside,
          blackQueenside: gameAccount.castlingRights.blackQueenside,
        };

        await tx
          .insert(games)
          .values({
            pubkey,
            gameId: Number(gameAccount.gameId),
            integratorId: gameAccount.integratorId.toString(),
            bump: gameAccount.bump,

            // Players
            playerWhite: gameAccount.playerWhite.toString(),
            playerBlack: isSome(gameAccount.playerBlack)
              ? gameAccount.playerBlack.value.toString()
              : null,
            playerWhiteDeposited: gameAccount.playerWhiteDeposited,
            playerBlackDeposited: gameAccount.playerBlackDeposited,

            // Game State
            gameStatus: this.mapGameStatus(gameAccount.gameStatus),
            currentTurn: this.mapPlayerColor(gameAccount.currentTurn),
            boardState: boardStateJson,
            moveCount: gameAccount.moveCount,
            halfmoveClock: gameAccount.halfmoveClock,
            fullmoveNumber: gameAccount.fullmoveNumber,

            // Chess-specific state
            castlingRights: castlingRightsJson,
            enPassantSquare: isSome(gameAccount.enPassantSquare)
              ? gameAccount.enPassantSquare.value
              : null,
            kingWhiteSquare: gameAccount.kingWhiteSquare,
            kingBlackSquare: gameAccount.kingBlackSquare,
            lastMove: isSome(gameAccount.lastMove)
              ? {
                  fromSquare: gameAccount.lastMove.value.fromSquare,
                  toSquare: gameAccount.lastMove.value.toSquare,
                  pieceMoved: gameAccount.lastMove.value.pieceMoved,
                  capturedPiece: isSome(
                    gameAccount.lastMove.value.capturedPiece,
                  )
                    ? gameAccount.lastMove.value.capturedPiece.value
                    : null,
                  specialMove: gameAccount.lastMove.value.specialMove,
                }
              : null,

            // Financial
            tokenMint: gameAccount.tokenMint.toString(),
            tokenVault: gameAccount.tokenVault.toString(),
            entryFee: Number(gameAccount.entryFee),
            totalPrizePool: Number(gameAccount.totalPrizePool),

            // Game Outcome
            winner: isSome(gameAccount.winner)
              ? gameAccount.winner.value.toString()
              : null,
            gameResult: this.mapGameResult(gameAccount.gameResult),

            // Timing
            createdAt: new Date(Number(gameAccount.createdAt) * 1000),
            startedAt: isSome(gameAccount.startedAt)
              ? new Date(Number(gameAccount.startedAt.value) * 1000)
              : null,
            lastMoveAt: isSome(gameAccount.lastMoveAt)
              ? new Date(Number(gameAccount.lastMoveAt.value) * 1000)
              : null,
            finishedAt: isSome(gameAccount.finishedAt)
              ? new Date(Number(gameAccount.finishedAt.value) * 1000)
              : null,
            moveTimeLimit: isSome(gameAccount.moveTimeLimit)
              ? gameAccount.moveTimeLimit.value
              : null,
            totalTimeLimitWhite: isSome(gameAccount.totalTimeLimitWhite)
              ? gameAccount.totalTimeLimitWhite.value
              : null,
            totalTimeLimitBlack: isSome(gameAccount.totalTimeLimitBlack)
              ? gameAccount.totalTimeLimitBlack.value
              : null,
            timeUsedWhite: gameAccount.timeUsedWhite,
            timeUsedBlack: gameAccount.timeUsedBlack,

            // Game Settings
            ratedGame: gameAccount.ratedGame,
            allowDrawOffers: gameAccount.allowDrawOffers,

            // Draw offers
            drawOfferPending: gameAccount.drawOfferPending,
            drawOfferedBy: isSome(gameAccount.drawOfferedBy)
              ? this.mapPlayerColor(gameAccount.drawOfferedBy.value)
              : null,
            drawOfferedAt: isSome(gameAccount.drawOfferedAt)
              ? new Date(Number(gameAccount.drawOfferedAt.value) * 1000)
              : null,

            // Game escrow
            totalDeposited: Number(gameAccount.totalDeposited),
            whiteDeposit: Number(gameAccount.whiteDeposit),
            blackDeposit: Number(gameAccount.blackDeposit),
            isLocked: gameAccount.isLocked,
            whiteClaimed: gameAccount.whiteClaimed,
            blackClaimed: gameAccount.blackClaimed,
            whiteClaimedAmount: Number(gameAccount.whiteClaimedAmount),
            blackClaimedAmount: Number(gameAccount.blackClaimedAmount),
            distributionComplete: gameAccount.distributionComplete,

            // Metadata for tracking
            accountCreatedAt: new Date(),
            accountUpdatedAt: new Date(),
            createdSlot: slot,
            updatedSlot: slot,
            lastSignature: signature,
          })
          .onConflictDoUpdate({
            target: games.pubkey,
            set: {
              playerBlack: isSome(gameAccount.playerBlack)
                ? gameAccount.playerBlack.value.toString()
                : null,
              playerWhiteDeposited: gameAccount.playerWhiteDeposited,
              playerBlackDeposited: gameAccount.playerBlackDeposited,
              gameStatus: this.mapGameStatus(gameAccount.gameStatus),
              currentTurn: this.mapPlayerColor(gameAccount.currentTurn),
              boardState: boardStateJson,
              moveCount: gameAccount.moveCount,
              halfmoveClock: gameAccount.halfmoveClock,
              fullmoveNumber: gameAccount.fullmoveNumber,
              castlingRights: castlingRightsJson,
              enPassantSquare: isSome(gameAccount.enPassantSquare)
                ? gameAccount.enPassantSquare.value
                : null,
              kingWhiteSquare: gameAccount.kingWhiteSquare,
              kingBlackSquare: gameAccount.kingBlackSquare,
              lastMove: isSome(gameAccount.lastMove)
                ? {
                    fromSquare: gameAccount.lastMove.value.fromSquare,
                    toSquare: gameAccount.lastMove.value.toSquare,
                    pieceMoved: gameAccount.lastMove.value.pieceMoved,
                    capturedPiece: isSome(
                      gameAccount.lastMove.value.capturedPiece,
                    )
                      ? gameAccount.lastMove.value.capturedPiece.value
                      : null,
                    // specialMove: this.mapSpecialMove(
                    //   gameAccount.lastMove.value.specialMove,
                    // ),
                    specialMove: gameAccount.lastMove.value.specialMove,
                  }
                : null,
              totalPrizePool: Number(gameAccount.totalPrizePool),
              winner: isSome(gameAccount.winner)
                ? gameAccount.winner.value.toString()
                : null,
              gameResult: this.mapGameResult(gameAccount.gameResult),
              startedAt: isSome(gameAccount.startedAt)
                ? new Date(Number(gameAccount.startedAt.value) * 1000)
                : null,
              lastMoveAt: isSome(gameAccount.lastMoveAt)
                ? new Date(Number(gameAccount.lastMoveAt.value) * 1000)
                : null,
              finishedAt: isSome(gameAccount.finishedAt)
                ? new Date(Number(gameAccount.finishedAt.value) * 1000)
                : null,
              timeUsedWhite: gameAccount.timeUsedWhite,
              timeUsedBlack: gameAccount.timeUsedBlack,
              drawOfferPending: gameAccount.drawOfferPending,
              drawOfferedBy: isSome(gameAccount.drawOfferedBy)
                ? this.mapPlayerColor(gameAccount.drawOfferedBy.value)
                : null,
              drawOfferedAt: isSome(gameAccount.drawOfferedAt)
                ? new Date(Number(gameAccount.drawOfferedAt.value) * 1000)
                : null,
              totalDeposited: Number(gameAccount.totalDeposited),
              whiteDeposit: Number(gameAccount.whiteDeposit),
              blackDeposit: Number(gameAccount.blackDeposit),
              isLocked: gameAccount.isLocked,
              whiteClaimed: gameAccount.whiteClaimed,
              blackClaimed: gameAccount.blackClaimed,
              whiteClaimedAmount: Number(gameAccount.whiteClaimedAmount),
              blackClaimedAmount: Number(gameAccount.blackClaimedAmount),
              distributionComplete: gameAccount.distributionComplete,
              accountUpdatedAt: new Date(),
              updatedSlot: slot,
              lastSignature: signature,
            },
          });

        await this.updatePlayerStats(tx, gameAccount, isNewGame);
      });

      logger.info('Saved game account', { pubkey });
    } catch (error) {
      logger.error('Error saving game account', {
        pubkey: pubkey,
        error,
      });
      throw error;
    }
  }

  /**
   * Saves a move history account to the database
   */
  private async saveMoveHistoryAccount(
    pubkey: string,
    moveHistoryAccount: MoveHistory,
    slot: number,
    signature: string | null,
  ) {
    try {
      const existingGameAccount = await db.query.games.findFirst({
        where: eq(games.pubkey, moveHistoryAccount.gameAccount.toString()),
      });

      if (existingGameAccount) {
        console.log('moveHistoryAccount', pubkey);
        await db
          .insert(moveHistories)
          .values({
            pubkey,
            gameAccount: moveHistoryAccount.gameAccount.toString(),
            historyBump: moveHistoryAccount.historyBump,
            moveCount: moveHistoryAccount.moveCount,
            moves: moveHistoryAccount.moves.map((move) => ({
              fromSquare: move.fromSquare,
              toSquare: move.toSquare,
              pieceMoved: move.pieceMoved,
              capturedPiece: move.capturedPiece,
              specialMove: move.specialMove,
              promotionPiece: move.promotionPiece,
              timestamp: Number(move.timestamp) as any,
            })),
            createdAt: new Date(),
            updatedAt: new Date(),
            slot,
            signature,
          })
          .onConflictDoUpdate({
            target: moveHistories.pubkey,
            set: {
              moveCount: moveHistoryAccount.moveCount,
              // moves: moveHistoryAccount.moves.slice(
              //   0,
              //   moveHistoryAccount.moveCount,
              // ),
              moves: moveHistoryAccount.moves.map((move) => ({
                fromSquare: move.fromSquare,
                toSquare: move.toSquare,
                pieceMoved: move.pieceMoved,
                capturedPiece: move.capturedPiece,
                specialMove: move.specialMove,
                promotionPiece: move.promotionPiece,
                timestamp: Number(move.timestamp) as any,
              })),
              updatedAt: new Date(),
              slot,
              signature,
            },
          });

        logger.info('Saved move history account', {
          pubkey,
        });
      } else {
        console.error('XXXXXXXXX GAME NOT FOUND');
      }
    } catch (error) {
      logger.error('Error saving move history account', {
        pubkey,
        error,
      });
      throw error;
    }
  }

  /**
   * Saves an integrator config account to the database
   */
  private async saveIntegratorConfig(
    accountPubkey: string,
    integratorConfig: IntegratorConfig,
    slot: number,
    signature: string | null,
  ) {
    try {
      // Insert or update the integrator config in the database
      await db
        .insert(integratorConfigs)
        .values({
          pubkey: accountPubkey,
          integratorId: integratorConfig.integratorId.toString(),
          integrator: integratorConfig.integrator.toString(),
          feeBasisPoints: integratorConfig.feeBasisPoints,
          feeVault: integratorConfig.feeVault.toString(),
          totalGamesCreated: Number(integratorConfig.totalGamesCreated),
          activeGamesCount: integratorConfig.activeGamesCount,
          totalVolume: Number(integratorConfig.totalVolume),
          platformFeesCollected: Number(integratorConfig.platformFeesCollected),
          nextGameId: Number(integratorConfig.nextGameId),
          bump: integratorConfig.bump,
          createdAt: new Date(),
          updatedAt: new Date(),
          slot,
          signature,
        })
        .onConflictDoUpdate({
          target: integratorConfigs.pubkey,
          set: {
            totalGamesCreated: Number(integratorConfig.totalGamesCreated),
            activeGamesCount: integratorConfig.activeGamesCount,
            totalVolume: Number(integratorConfig.totalVolume),
            platformFeesCollected: Number(
              integratorConfig.platformFeesCollected,
            ),
            nextGameId: Number(integratorConfig.nextGameId),
            updatedAt: new Date(),
            slot,
            signature,
          },
        });

      logger.info('Saved integrator config account', {
        pubkey: accountPubkey,
      });
    } catch (error) {
      logger.error('Error saving integrator config account', {
        pubkey: accountPubkey,
        error,
      });
      throw error;
    }
  }

  /**
   * Saves a platform config account to the database
   */
  private async savePlatformConfig(
    accountPubkey: string,
    platformConfig: PlatformConfig,
    slot: number,
    signature: string | null,
  ) {
    try {
      // Insert or update the platform config in the database
      await db
        .insert(platformConfigs)
        .values({
          pubkey: accountPubkey,
          feeBasisPoints: platformConfig.feeBasisPoints,
          authority: platformConfig.authority.toString(),
          feeVault: platformConfig.feeVault.toString(),
          bump: platformConfig.bump,
          createdAt: new Date(),
          updatedAt: new Date(),
          slot,
          signature,
        })
        .onConflictDoUpdate({
          target: platformConfigs.pubkey,
          set: {
            feeBasisPoints: platformConfig.feeBasisPoints,
            authority: platformConfig.authority.toString(),
            feeVault: platformConfig.feeVault.toString(),
            updatedAt: new Date(),
            slot,
            signature,
          },
        });

      logger.info('Saved platform config account', {
        pubkey: accountPubkey,
      });
    } catch (error) {
      logger.error('Error saving platform config account', {
        pubkey: accountPubkey,
        error,
      });
      throw error;
    }
  }

  /**
   * Updates or creates player records based on game data
   */
  private async updatePlayerStats(
    tx: any,
    gameAccount: GameAccount,
    isNewGame: boolean = false,
  ) {
    const whitePlayer = gameAccount.playerWhite.toString();
    const blackPlayer = isSome(gameAccount.playerBlack)
      ? gameAccount.playerBlack.value.toString()
      : null;

    const gameTimestamp = new Date(Number(gameAccount.createdAt) * 1000);
    const isGameFinished = gameAccount.gameStatus === GameStatusEnum.Finished;
    const winner = isSome(gameAccount.winner)
      ? gameAccount.winner.value.toString()
      : null;

    // Update white player
    await this.upsertPlayer(tx, whitePlayer, {
      isWhite: true,
      isNewGame,
      isGameFinished,
      isWinner: winner === whitePlayer,
      entryFee: Number(gameAccount.entryFee),
      winnings: winner === whitePlayer ? Number(gameAccount.totalPrizePool) : 0,
      gameTimestamp,
      moveCount: gameAccount.moveCount,
      gameResult: gameAccount.gameResult,
    });

    // Update black player if exists
    if (blackPlayer) {
      await this.upsertPlayer(tx, blackPlayer, {
        isWhite: false,
        isNewGame,
        isGameFinished,
        isWinner: winner === blackPlayer,
        entryFee: Number(gameAccount.entryFee),
        winnings:
          winner === blackPlayer ? Number(gameAccount.totalPrizePool) : 0,
        gameTimestamp,
        moveCount: gameAccount.moveCount,
        gameResult: gameAccount.gameResult,
      });
    }
  }

  /**
   * Upserts a player record with updated statistics
   */
  private async upsertPlayer(
    tx: any,
    playerPubkey: string,
    gameData: {
      isWhite: boolean;
      isNewGame: boolean;
      isGameFinished: boolean;
      isWinner: boolean;
      entryFee: number;
      winnings: number;
      gameTimestamp: Date;
      moveCount: number;
      gameResult: GameResultEnum;
    },
  ) {
    const {
      isWhite,
      isGameFinished,
      isWinner,
      entryFee,
      winnings,
      gameTimestamp,
      moveCount,
      gameResult,
    } = gameData;

    // Determine game outcome
    const isDraw =
      gameResult === GameResultEnum.Stalemate ||
      gameResult === GameResultEnum.DrawByAgreement ||
      gameResult === GameResultEnum.FiftyMoveRule ||
      gameResult === GameResultEnum.InsufficientMaterial ||
      gameResult === GameResultEnum.ThreefoldRepetition;

    const isCancelled = gameResult === GameResultEnum.Abandoned;
    const isTimedOut = gameResult === GameResultEnum.TimeOut;

    await tx
      .insert(players)
      .values({
        pubkey: playerPubkey,
        totalGames: 1,
        gamesAsWhite: isWhite ? 1 : 0,
        gamesAsBlack: isWhite ? 0 : 1,
        wins: isGameFinished && isWinner ? 1 : 0,
        losses: isGameFinished && !isWinner && !isDraw ? 1 : 0,
        draws: isGameFinished && isDraw ? 1 : 0,
        gamesCancelled: isCancelled ? 1 : 0,
        gamesTimedOut: isTimedOut ? 1 : 0,
        totalEntryFees: entryFee,
        totalWinnings: winnings,
        netEarnings: winnings - entryFee,
        totalMovesPlayed: moveCount,
        firstGameAt: gameTimestamp,
        lastGameAt: gameTimestamp,
        lastActiveAt: gameTimestamp,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: players.pubkey,
        set: {
          totalGames: sql`${players.totalGames} + 1`,
          gamesAsWhite: sql`${players.gamesAsWhite} + ${isWhite ? 1 : 0}`,
          gamesAsBlack: sql`${players.gamesAsBlack} + ${isWhite ? 0 : 1}`,
          wins: sql`${players.wins} + ${isGameFinished && isWinner ? 1 : 0}`,
          losses: sql`${players.losses} + ${isGameFinished && !isWinner && !isDraw ? 1 : 0}`,
          draws: sql`${players.draws} + ${isGameFinished && isDraw ? 1 : 0}`,
          gamesCancelled: sql`${players.gamesCancelled} + ${isCancelled ? 1 : 0}`,
          gamesTimedOut: sql`${players.gamesTimedOut} + ${isTimedOut ? 1 : 0}`,
          totalEntryFees: sql`${players.totalEntryFees} + ${entryFee}`,
          totalWinnings: sql`${players.totalWinnings} + ${winnings}`,
          netEarnings: sql`${players.netEarnings} + ${winnings - entryFee}`,
          totalMovesPlayed: sql`${players.totalMovesPlayed} + ${moveCount}`,
          lastGameAt: gameTimestamp,
          lastActiveAt: gameTimestamp,
          updatedAt: new Date(),
        },
      });
  }
}
