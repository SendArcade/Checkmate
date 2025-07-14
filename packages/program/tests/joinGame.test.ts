import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PublicKey, Keypair } from "@solana/web3.js";
import { Chess } from "../target/types/chess";
import { GameStatus, PlayerColor, TEST } from "./utils/constants";
import {
  findGameAuthorityPDA,
  findGamePDA,
  findMoveHistoryPDA,
  findTokenVaultPDA,
} from "./utils/pda";
import { setupTestEnvironment } from "./utils/setup";
import BN from "bn.js";
import { assert } from "chai";
import { setupTestEnvironmentWithConfig } from "./utils/setup";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { parseGameStatus, parsePlayerColor } from "./utils/helper";

describe("Join Game", () => {
  let program: Program<Chess>;
  let playerWhite: Keypair;
  let playerBlack: Keypair;
  let randomUser: Keypair;
  let tokenMint: PublicKey;
  let integratorId: PublicKey;
  let integratorConfig: PublicKey;
  let playerWhiteTokenAccount: PublicKey;
  let playerBlackTokenAccount: PublicKey;
  let randomUserTokenAccount: PublicKey;
  let gameAccount: PublicKey;
  let tokenVault: PublicKey;
  let moveHistory: PublicKey;
  let gameAuthority: PublicKey;

  before(async () => {
    // Set up test environment
    const env = await setupTestEnvironmentWithConfig();
    program = env.program;
    playerWhite = env.playerWhite;
    playerBlack = env.playerBlack;
    randomUser = env.integrator; // Using integrator as random user
    tokenMint = env.mint.publicKey;
    integratorId = env.integratorId;
    integratorConfig = env.integratorConfig;

    // Get token accounts
    playerWhiteTokenAccount = env.tokenAccounts.get(playerWhite.publicKey)!;
    playerBlackTokenAccount = env.tokenAccounts.get(playerBlack.publicKey)!;
    randomUserTokenAccount = env.tokenAccounts.get(randomUser.publicKey)!;

    // Get game authority PDA
    [gameAuthority] = findGameAuthorityPDA();
  });

  describe("Joining Games with Zero Entry Fee", () => {
    beforeEach(async () => {
      // Create a fresh game with zero entry fee for each test
      const integratorData = await program.account.integratorConfig.fetch(
        integratorConfig
      );
      const gameId = new BN(integratorData.nextGameId.toString());

      // Find game PDAs
      [gameAccount] = findGamePDA(integratorId, gameId);

      [tokenVault] = findTokenVaultPDA(tokenMint, gameAccount);

      [moveHistory] = findMoveHistoryPDA(gameAccount);

      // Create a game with zero entry fee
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

      await new Promise((resolve) => setTimeout(resolve, 1000)); // Wait for game creation to propagate
    });

    it("should allow another player to join the game", async () => {
      // Join the game as black
      await program.methods
        .joinGame()
        .accountsPartial({
          joiner: playerBlack.publicKey,
          integratorConfig,
          gameAuthority,
          gameAccount,
          tokenMint,
          tokenVault,
          playerTokenAccount: playerBlackTokenAccount,
          moveHistory,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([playerBlack])
        .rpc();

      // Fetch the game to verify
      const game = await program.account.gameAccount.fetch(gameAccount);

      // Assertions
      assert.isTrue(
        game.playerBlack?.equals(playerBlack.publicKey),
        "Black player should be set to joiner"
      );
      assert.equal(
        parseGameStatus(game.gameStatus),
        GameStatus.InProgress,
        "Game status should be in progress"
      );
      assert.exists(game.startedAt, "Game should have a start time");
    });

    it("should prevent the game creator from joining their own game", async () => {
      try {
        // Try to join the game as the creator
        await program.methods
          .joinGame()
          .accountsPartial({
            joiner: playerWhite.publicKey,
            integratorConfig,
            gameAuthority,
            gameAccount,
            tokenMint,
            tokenVault,
            playerTokenAccount: playerWhiteTokenAccount,
            moveHistory,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([playerWhite])
          .rpc();

        assert.fail("Should not allow creator to join their own game");
      } catch (err) {
        // Expected error
        assert.include(
          err.message,
          "Error",
          "Transaction should fail with appropriate error"
        );
      }
    });

    it("should prevent joining a game that already has two players", async () => {
      // First, have playerBlack join the game
      await program.methods
        .joinGame()
        .accountsPartial({
          joiner: playerBlack.publicKey,
          integratorConfig,
          gameAuthority,
          gameAccount,
          tokenMint,
          tokenVault,
          playerTokenAccount: playerBlackTokenAccount,
          moveHistory,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([playerBlack])
        .rpc();

      // Now try to have randomUser join the same game
      try {
        await program.methods
          .joinGame()
          .accountsPartial({
            joiner: randomUser.publicKey,
            integratorConfig,
            gameAuthority,
            gameAccount,
            tokenMint,
            tokenVault,
            playerTokenAccount: randomUserTokenAccount,
            moveHistory,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([randomUser])
          .rpc();

        assert.fail("Should not allow joining a full game");
      } catch (err) {
        // Expected error
        assert.include(
          err.message,
          "Error",
          "Transaction should fail with appropriate error"
        );
      }
    });
  });

  describe("Joining Games with Entry Fee", () => {
    beforeEach(async () => {
      // Create a fresh game with entry fee for each test
      const integratorData = await program.account.integratorConfig.fetch(
        integratorConfig
      );
      const gameId = new BN(integratorData.nextGameId.toString());

      [gameAccount] = findGamePDA(integratorId, gameId);

      [tokenVault] = findTokenVaultPDA(tokenMint, gameAccount);

      [moveHistory] = findMoveHistoryPDA(gameAccount);

      // Create a game with entry fee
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
    });

    it("should allow another player to join with entry fee", async () => {
      // Join the game as black
      await program.methods
        .joinGame()
        .accountsPartial({
          joiner: playerBlack.publicKey,
          integratorConfig,
          gameAuthority,
          gameAccount,
          tokenMint,
          tokenVault,
          playerTokenAccount: playerBlackTokenAccount,
          moveHistory,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([playerBlack])
        .rpc();

      // Fetch the game to verify
      const game = await program.account.gameAccount.fetch(gameAccount);

      // Assertions
      assert.isTrue(
        game.playerBlack?.equals(playerBlack.publicKey),
        "Black player should be set to joiner"
      );
      assert.equal(
        parseGameStatus(game.gameStatus),
        GameStatus.InProgress,
        "Game status should be in progress"
      );
      assert.equal(
        game.playerBlackDeposited,
        true,
        "Black player should be marked as deposited"
      );

      // Verify prize pool
      const expectedTotalPrize = TEST.DEFAULT_ENTRY_FEE.muln(2); // 2x entry fee
      assert.equal(
        game.totalPrizePool.toString(),
        expectedTotalPrize.toString(),
        "Total prize pool should be 2x entry fee"
      );

      // Verify deposits
      assert.equal(
        game.blackDeposit.toString(),
        TEST.DEFAULT_ENTRY_FEE.toString(),
        "Black deposit should match entry fee"
      );
      assert.equal(
        game.totalDeposited.toString(),
        expectedTotalPrize.toString(),
        "Total deposited should match 2x entry fee"
      );
    });

    it("should update integrator stats when game starts", async () => {
      // Get initial integrator data
      const initialIntegratorData =
        await program.account.integratorConfig.fetch(integratorConfig);
      const initialActiveGames = initialIntegratorData.activeGamesCount;

      // Join the game as black
      await program.methods
        .joinGame()
        .accountsPartial({
          joiner: playerBlack.publicKey,
          integratorConfig,
          gameAuthority,
          gameAccount,
          tokenMint,
          tokenVault,
          playerTokenAccount: playerBlackTokenAccount,
          moveHistory,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([playerBlack])
        .rpc();

      // Get updated integrator data
      const updatedIntegratorData =
        await program.account.integratorConfig.fetch(integratorConfig);

      // Verify active games count remains the same (game was already counted at creation)
      assert.equal(
        updatedIntegratorData.activeGamesCount,
        initialActiveGames,
        "Active games count should remain the same"
      );
    });
  });

  describe("Game State After Joining", () => {
    let gameState: any;

    before(async () => {
      // Create a game
      const integratorData = await program.account.integratorConfig.fetch(
        integratorConfig
      );
      const gameId = new BN(integratorData.nextGameId.toString());

      // Find game PDAs
      [gameAccount] = findGamePDA(integratorId, gameId);

      [tokenVault] = findTokenVaultPDA(tokenMint, gameAccount);

      [moveHistory] = findMoveHistoryPDA(gameAccount);

      // Create a standard game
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

      // Join the game
      await program.methods
        .joinGame()
        .accountsPartial({
          joiner: playerBlack.publicKey,
          integratorConfig,
          gameAuthority,
          gameAccount,
          tokenMint,
          tokenVault,
          playerTokenAccount: playerBlackTokenAccount,
          moveHistory,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([playerBlack])
        .rpc();

      await new Promise((resolve) => setTimeout(resolve, 1000)); // Wait for game state to update

      // Fetch the game state
      gameState = await program.account.gameAccount.fetch(gameAccount);
    });

    it("[gameAccount] = findGamePDA(integratorId, gameId);", () => {
      assert.equal(
        parseGameStatus(gameState.gameStatus),
        GameStatus.InProgress,
        "Game status should be InProgress"
      );
    });

    it("should set current turn to White", () => {
      assert.equal(
        parsePlayerColor(gameState.currentTurn),
        PlayerColor.White,
        "Current turn should be White"
      );
    });

    it("should record game start time", () => {
      assert.exists(gameState.startedAt, "Game should have a start time");
    });

    it("should maintain initial board state", () => {
      // Check a few key positions to ensure board hasn't changed
      assert.equal(gameState.boardState[0], 0x14, "a1 should have white rook");
      assert.equal(gameState.boardState[4], 0x16, "e1 should have white king");
      assert.equal(gameState.boardState[60], 0x26, "e8 should have black king");
      assert.equal(gameState.boardState[63], 0x24, "h8 should have black rook");
    });
  });
});
