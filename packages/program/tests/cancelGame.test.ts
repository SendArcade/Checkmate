import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PublicKey, Keypair } from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { Chess } from "../target/types/chess";
import { GameStatus, GameResult, TEST } from "./utils/constants";
import {
  findGameAuthorityPDA,
  findGamePDA,
  findMoveHistoryPDA,
  findTokenVaultPDA,
} from "./utils/pda";
import { setupTestEnvironmentWithConfig } from "./utils/setup";
import BN from "bn.js";
import { assert } from "chai";
import { parseGameStatus, parseGameResult } from "./utils/helper";

describe("Cancel Game", () => {
  let program: Program<Chess>;
  let connection: anchor.web3.Connection;
  let admin: Keypair;
  let integrator: Keypair;
  let playerWhite: Keypair;
  let playerBlack: Keypair;
  let tokenMint: PublicKey;
  let integratorId: PublicKey;
  let integratorConfig: PublicKey;
  let platformConfig: PublicKey;
  let playerWhiteTokenAccount: PublicKey;
  let playerBlackTokenAccount: PublicKey;

  before(async () => {
    // Set up test environment
    const env = await setupTestEnvironmentWithConfig();
    program = env.program;
    connection = env.connection;
    admin = env.admin;
    integrator = env.integrator;
    playerWhite = env.playerWhite;
    playerBlack = env.playerBlack;
    tokenMint = env.mint.publicKey;
    integratorId = env.integratorId;
    integratorConfig = env.integratorConfig;
    platformConfig = env.platformConfig;

    // Get player token accounts
    playerWhiteTokenAccount = env.tokenAccounts.get(
      playerWhite.publicKey.toBase58()
    )!;
    playerBlackTokenAccount = env.tokenAccounts.get(
      playerBlack.publicKey.toBase58()
    )!;
  });

  describe("Successful Game Cancellation", () => {
    it("should cancel a game with zero entry fee", async () => {
      // Get the next game ID
      const integratorData = await program.account.integratorConfig.fetch(
        integratorConfig
      );
      const gameId = new BN(integratorData.nextGameId.toString());
      const initialActiveGamesCount = integratorData.activeGamesCount;

      // Find PDAs
      const [gameAccount] = findGamePDA(integratorId, gameId);
      const [gameAuthority] = findGameAuthorityPDA();
      const [tokenVault] = findTokenVaultPDA(tokenMint, gameAccount);
      const [moveHistory] = findMoveHistoryPDA(gameAccount);

      // Create game with zero entry fee
      await program.methods
        .createGame(new BN(0), null, false, true)
        .accountsPartial({
          creator: playerWhite.publicKey,
          integratorConfig,
          gameAuthority,
          gameAccount,
          tokenMint,
          creatorTokenAccount: playerWhiteTokenAccount,
          tokenVault,
          moveHistory,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([playerWhite])
        .rpc();

      // Verify game was created and is waiting for player
      let gameData = await program.account.gameAccount.fetch(gameAccount);
      assert.equal(
        parseGameStatus(gameData.gameStatus),
        GameStatus.WaitingForPlayer,
        "Game should be waiting for player"
      );

      // Cancel the game
      await program.methods
        .cancelGame()
        .accountsPartial({
          creator: playerWhite.publicKey,
          integratorConfig,
          gameAuthority,
          gameAccount,
          tokenMint,
          tokenVault,
          playerTokenAccount: playerWhiteTokenAccount,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([playerWhite])
        .rpc();

      // Verify game was cancelled
      gameData = await program.account.gameAccount.fetch(gameAccount);
      assert.equal(
        parseGameStatus(gameData.gameStatus),
        GameStatus.Cancelled,
        "Game should be cancelled"
      );
      assert.equal(
        parseGameResult(gameData.gameResult),
        GameResult.Abandoned,
        "Game result should be abandoned"
      );
      assert.isNotNull(
        gameData.finishedAt,
        "Game should have finished timestamp"
      );

      // Verify integrator config was updated
      const updatedIntegratorData =
        await program.account.integratorConfig.fetch(integratorConfig);
      assert.equal(
        updatedIntegratorData.activeGamesCount,
        initialActiveGamesCount,
        "Active games count should be decremented"
      );

      // Verify draw offer was cleared
      assert.equal(
        gameData.drawOfferPending,
        false,
        "Draw offer should be cleared"
      );
      assert.isNull(gameData.drawOfferedBy, "Draw offered by should be null");
    });

    it("should cancel a game with entry fee and refund creator", async () => {
      const entryFee = TEST.DEFAULT_ENTRY_FEE;

      // Get initial balances
      const initialPlayerBalance = await connection.getTokenAccountBalance(
        playerWhiteTokenAccount
      );
      const integratorData = await program.account.integratorConfig.fetch(
        integratorConfig
      );
      const initialActiveGamesCount = integratorData.activeGamesCount;
      const initialTotalVolume = integratorData.totalVolume;

      // Get the next game ID
      const gameId = new BN(integratorData.nextGameId.toString());

      // Find PDAs
      const [gameAccount] = findGamePDA(integratorId, gameId);
      const [gameAuthority] = findGameAuthorityPDA();
      const [tokenVault] = findTokenVaultPDA(tokenMint, gameAccount);
      const [moveHistory] = findMoveHistoryPDA(gameAccount);

      // Create game with entry fee
      await program.methods
        .createGame(entryFee, null, false, true)
        .accountsPartial({
          creator: playerWhite.publicKey,
          integratorConfig,
          gameAuthority,
          gameAccount,
          tokenMint,
          creatorTokenAccount: playerWhiteTokenAccount,
          tokenVault,
          moveHistory,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([playerWhite])
        .rpc();

      // Verify entry fee was deducted
      const afterCreateBalance = await connection.getTokenAccountBalance(
        playerWhiteTokenAccount
      );
      const expectedAfterCreate = new BN(initialPlayerBalance.value.amount)
        .sub(entryFee)
        .toString();
      assert.equal(
        afterCreateBalance.value.amount,
        expectedAfterCreate,
        "Entry fee should be deducted from player balance"
      );

      // Verify token vault has the entry fee
      const vaultBalance = await connection.getTokenAccountBalance(tokenVault);
      assert.equal(
        vaultBalance.value.amount,
        entryFee.toString(),
        "Token vault should contain entry fee"
      );

      // Cancel the game
      await program.methods
        .cancelGame()
        .accountsPartial({
          creator: playerWhite.publicKey,
          integratorConfig,
          gameAuthority,
          gameAccount,
          tokenMint,
          tokenVault,
          playerTokenAccount: playerWhiteTokenAccount,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([playerWhite])
        .rpc();

      // Verify refund was processed
      const finalPlayerBalance = await connection.getTokenAccountBalance(
        playerWhiteTokenAccount
      );
      assert.equal(
        finalPlayerBalance.value.amount,
        initialPlayerBalance.value.amount,
        "Player should be refunded the full entry fee"
      );

      // Verify token vault is empty
      const finalVaultBalance = await connection.getTokenAccountBalance(
        tokenVault
      );
      assert.equal(
        finalVaultBalance.value.amount,
        "0",
        "Token vault should be empty after refund"
      );

      // Verify game state was updated
      const gameData = await program.account.gameAccount.fetch(gameAccount);
      assert.equal(
        parseGameStatus(gameData.gameStatus),
        GameStatus.Cancelled,
        "Game should be cancelled"
      );
      assert.equal(
        parseGameResult(gameData.gameResult),
        GameResult.Abandoned,
        "Game result should be abandoned"
      );
      assert.equal(
        gameData.whiteDeposit.toString(),
        "0",
        "White deposit should be reset to 0"
      );
      assert.equal(
        gameData.totalDeposited.toString(),
        "0",
        "Total deposited should be reset to 0"
      );
      assert.isNotNull(
        gameData.finishedAt,
        "Game should have finished timestamp"
      );

      // Verify integrator config was updated
      const updatedIntegratorData =
        await program.account.integratorConfig.fetch(integratorConfig);
      assert.equal(
        updatedIntegratorData.activeGamesCount,
        initialActiveGamesCount,
        "Active games count should be decremented"
      );
      assert.equal(
        updatedIntegratorData.totalVolume.toString(),
        initialTotalVolume.toString(),
        "Total volume should be decremented by entry fee"
      );
    });
  });

  describe("Cancellation Failure Cases", () => {
    it("should fail to cancel game if not the creator", async () => {
      // Get the next game ID
      const integratorData = await program.account.integratorConfig.fetch(
        integratorConfig
      );
      const gameId = new BN(integratorData.nextGameId.toString());

      // Find PDAs
      const [gameAccount] = findGamePDA(integratorId, gameId);
      const [gameAuthority] = findGameAuthorityPDA();
      const [tokenVault] = findTokenVaultPDA(tokenMint, gameAccount);
      const [moveHistory] = findMoveHistoryPDA(gameAccount);

      // Create game with playerWhite as creator
      await program.methods
        .createGame(new BN(0), null, false, true)
        .accountsPartial({
          creator: playerWhite.publicKey,
          integratorConfig,
          gameAuthority,
          gameAccount,
          tokenMint,
          creatorTokenAccount: playerWhiteTokenAccount,
          tokenVault,
          moveHistory,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([playerWhite])
        .rpc();

      // Try to cancel with playerBlack (not the creator)
      try {
        await program.methods
          .cancelGame()
          .accountsPartial({
            creator: playerBlack.publicKey, // Wrong creator
            integratorConfig,
            gameAuthority,
            gameAccount,
            tokenMint,
            tokenVault,
            playerTokenAccount: playerBlackTokenAccount,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([playerBlack])
          .rpc();

        assert.fail("Should not allow non-creator to cancel game");
      } catch (err) {
        assert.include(
          err.message,
          "Error",
          "Should fail with unauthorized error"
        );
      }
    });

    it("should fail to cancel game that is already in progress", async () => {
      const integratorData = await program.account.integratorConfig.fetch(
        integratorConfig
      );
      const gameId = new BN(integratorData.nextGameId.toString());

      const [gameAccount] = findGamePDA(integratorId, gameId);
      const [gameAuthority] = findGameAuthorityPDA();
      const [tokenVault] = findTokenVaultPDA(tokenMint, gameAccount);
      const [moveHistory] = findMoveHistoryPDA(gameAccount);

      // Create game with half entry fee
      await program.methods
        .createGame(new BN(0), null, false, true)
        .accountsPartial({
          creator: playerWhite.publicKey,
          integratorConfig,
          gameAuthority,
          gameAccount,
          tokenMint,
          creatorTokenAccount: playerWhiteTokenAccount,
          tokenVault,
          moveHistory,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([playerWhite])
        .rpc();

      // Join game with black player
      await program.methods
        .joinGame()
        .accountsPartial({
          joiner: playerBlack.publicKey,
          integratorConfig,
          gameAccount,
          gameAuthority,
          tokenMint,
          playerTokenAccount: playerBlackTokenAccount,
          tokenVault,
          moveHistory,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([playerBlack])
        .rpc();

      // Verify game is in progress
      const game = await program.account.gameAccount.fetch(gameAccount);
      assert.equal(
        parseGameStatus(game.gameStatus),
        GameStatus.InProgress,
        "Game should be in progress"
      );

      // Try to cancel the game that's already in progress
      try {
        await program.methods
          .cancelGame()
          .accountsPartial({
            creator: playerWhite.publicKey,
            integratorConfig,
            gameAuthority,
            gameAccount,
            tokenMint,
            tokenVault,
            playerTokenAccount: playerWhiteTokenAccount,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([playerWhite])
          .rpc();

        assert.fail("Should not allow cancelling game in progress");
      } catch (err) {
        assert.include(
          err.message,
          "Error",
          "Should fail with game not waiting error"
        );
      }
    });

    it("should fail to cancel game with wrong token account", async () => {
      // Get the next game ID
      const integratorData = await program.account.integratorConfig.fetch(
        integratorConfig
      );
      const gameId = new BN(integratorData.nextGameId.toString());

      // Find PDAs
      const [gameAccount] = findGamePDA(integratorId, gameId);
      const [gameAuthority] = findGameAuthorityPDA();
      const [tokenVault] = findTokenVaultPDA(tokenMint, gameAccount);
      const [moveHistory] = findMoveHistoryPDA(gameAccount);

      // Create game with entry fee
      await program.methods
        .createGame(TEST.DEFAULT_ENTRY_FEE, null, false, true)
        .accountsPartial({
          creator: playerWhite.publicKey,
          integratorConfig,
          gameAuthority,
          gameAccount,
          tokenMint,
          creatorTokenAccount: playerWhiteTokenAccount,
          tokenVault,
          moveHistory,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([playerWhite])
        .rpc();

      try {
        await program.methods
          .cancelGame()
          .accountsPartial({
            creator: playerWhite.publicKey,
            integratorConfig,
            gameAuthority,
            gameAccount,
            tokenMint,
            tokenVault,
            playerTokenAccount: playerBlackTokenAccount, // Wrong token account
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([playerWhite])
          .rpc();

        assert.fail("Should not allow cancelling with wrong token account");
      } catch (err) {
        assert.include(
          err.message,
          "Error",
          "Should fail with account validation error"
        );
      }
    });
  });
});
