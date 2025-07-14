import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PublicKey, Keypair, TokenAmount } from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  getAssociatedTokenAddressSync,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { Chess } from "../target/types/chess";
import {
  DEFAULT_TIME_CONTROLS,
  GameStatus,
  INITIAL_BOARD,
  PlayerColor,
  TEST,
} from "./utils/constants";
import {
  findGameAuthorityPDA,
  findGamePDA,
  findMoveHistoryPDA,
  findTokenVaultPDA,
} from "./utils/pda";
import {
  setupTestEnvironment,
  setupTestEnvironmentWithConfig,
} from "./utils/setup";
import BN from "bn.js";
import { assert } from "chai";
import { parseGameStatus, parsePlayerColor } from "./utils/helper";

describe("Create Game", () => {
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
  let initialPlayerBalance: TokenAmount;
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

    // Get player's token account
    playerWhiteTokenAccount = env.tokenAccounts.get(
      playerWhite.publicKey.toBase58()
    )!;

    initialPlayerBalance = (
      await connection.getTokenAccountBalance(playerWhiteTokenAccount)
    ).value;

    playerBlackTokenAccount = env.tokenAccounts.get(
      playerBlack.publicKey.toBase58()
    )!;
  });

  describe("Game Creation", () => {
    it("should create a game with zero entry fee", async () => {
      // Get the next game ID
      const integratorData = await program.account.integratorConfig.fetch(
        integratorConfig
      );
      const gameId = new BN(integratorData.nextGameId.toString());

      const [gameAccount, _] = findGamePDA(integratorId, gameId);

      const [gameAuthority, __] = findGameAuthorityPDA();

      const [tokenVault, ___] = findTokenVaultPDA(tokenMint, gameAccount);

      const [moveHistory, ____] = findMoveHistoryPDA(gameAccount);

      // Create game with zero entry fee
      const entryFee = new BN(0);

      await program.methods
        .createGame(
          entryFee,
          null, // No time control
          false, // Not rated
          true // Allow draw offers
        )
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

      // Fetch the game to verify
      const game = await program.account.gameAccount.fetch(gameAccount);

      // Assertions for basic game setup
      assert.isTrue(
        game.playerWhite.equals(playerWhite.publicKey),
        "White player should be set correctly"
      );
      assert.isNull(game.playerBlack, "Black player should be null initially");
      assert.equal(
        parseGameStatus(game.gameStatus),
        GameStatus.WaitingForPlayer,
        "Game status should be waiting for player"
      );
      assert.equal(
        parsePlayerColor(game.currentTurn),
        PlayerColor.White,
        "Current turn should be white"
      );
      assert.equal(game.entryFee.toString(), "0", "Entry fee should be zero");
      assert.equal(
        game.totalPrizePool.toString(),
        "0",
        "Prize pool should be zero"
      );
      assert.isTrue(
        game.tokenMint.equals(tokenMint),
        "Token mint should match"
      );
      assert.equal(game.ratedGame, false, "Game should not be rated");
      assert.equal(game.allowDrawOffers, true, "Draw offers should be allowed");

      // Verify board is set up correctly
      assert.deepEqual(
        Array.from(game.boardState).slice(0, 16),
        INITIAL_BOARD.slice(0, 16),
        "First two ranks should match initial board"
      );
      assert.deepEqual(
        Array.from(game.boardState).slice(48, 64),
        INITIAL_BOARD.slice(48, 64),
        "Last two ranks should match initial board"
      );

      // Verify integrator data was updated
      const updatedIntegratorData =
        await program.account.integratorConfig.fetch(integratorConfig);
      assert.equal(
        updatedIntegratorData.nextGameId.toString(),
        (gameId.toNumber() + 1).toString(),
        "Next game ID should be incremented"
      );
      assert.equal(
        updatedIntegratorData.totalGamesCreated.toString(),
        "1",
        "Total games created should be incremented"
      );
      assert.equal(
        updatedIntegratorData.activeGamesCount,
        1,
        "Active games count should be incremented"
      );
    });

    it("should create a game with entry fee", async () => {
      // Get the next game ID
      const integratorData = await program.account.integratorConfig.fetch(
        integratorConfig
      );
      const gameId = new BN(integratorData.nextGameId.toString());

      // Find PDAs
      const [gameAccount, _] = anchor.web3.PublicKey.findProgramAddressSync(
        [
          Buffer.from("chess_game"),
          integratorId.toBuffer(),
          gameId.toArrayLike(Buffer, "le", 8),
        ],
        program.programId
      );

      const [gameAuthority, __] = findGameAuthorityPDA();

      const [tokenVault, ___] = findTokenVaultPDA(tokenMint, gameAccount);

      const [moveHistory, ____] = findMoveHistoryPDA(gameAccount);

      // Create game with entry fee
      const entryFee = TEST.DEFAULT_ENTRY_FEE;

      await program.methods
        .createGame(
          entryFee,
          null, // No time control
          false, // Not rated
          true // Allow draw offers
        )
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

      // Fetch the game to verify
      const game = await program.account.gameAccount.fetch(gameAccount);

      // Verify the entry fee was set correctly
      assert.equal(
        game.entryFee.toString(),
        entryFee.toString(),
        "Entry fee should match"
      );

      // Check that the white player deposited
      assert.equal(
        game.playerWhiteDeposited,
        true,
        "White player should be marked as deposited"
      );

      // Check token vault balance
      // Note: In a real test, you'd want to check the actual token balance
      assert.equal(
        game.whiteDeposit.toString(),
        entryFee.toString(),
        "White deposit should match entry fee"
      );
      assert.equal(
        game.totalDeposited.toString(),
        entryFee.toString(),
        "Total deposited should match entry fee"
      );
    });

    it("should create a rated game with time control", async () => {
      // Get the next game ID
      const integratorData = await program.account.integratorConfig.fetch(
        integratorConfig
      );
      const gameId = new BN(integratorData.nextGameId.toString());

      // Find PDAs
      const [gameAccount, _] = anchor.web3.PublicKey.findProgramAddressSync(
        [
          Buffer.from("chess_game"),
          integratorId.toBuffer(),
          gameId.toArrayLike(Buffer, "le", 8),
        ],
        program.programId
      );

      const [gameAuthority, __] = findGameAuthorityPDA();

      const [tokenVault, ___] = findTokenVaultPDA(tokenMint, gameAccount);

      const [moveHistory, ____] = findMoveHistoryPDA(gameAccount);

      // Create a rated game with time control
      const entryFee = new BN(0);
      const timeControl = {
        initialTime: DEFAULT_TIME_CONTROLS.BLITZ.initialTime,
        increment: DEFAULT_TIME_CONTROLS.BLITZ.increment,
        moveTimeLimit: 30, // 30 seconds per move
      };

      await program.methods
        .createGame(
          entryFee,
          timeControl,
          true, // Rated game
          true // Allow draw offers
        )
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

      // Fetch the game to verify
      const game = await program.account.gameAccount.fetch(gameAccount);

      // Verify game settings
      assert.equal(game.ratedGame, true, "Game should be rated");
      assert.equal(
        game.totalTimeLimitWhite,
        timeControl.initialTime,
        "White time limit should match"
      );
      assert.equal(
        game.totalTimeLimitBlack,
        timeControl.initialTime,
        "Black time limit should match"
      );
      assert.equal(
        game.moveTimeLimit,
        timeControl.moveTimeLimit,
        "Move time limit should match"
      );
    });

    it("should reject game creation with excessive entry fee", async () => {
      // Get the next game ID
      const integratorData = await program.account.integratorConfig.fetch(
        integratorConfig
      );
      const gameId = new BN(integratorData.nextGameId.toString());

      // Find PDAs
      const [gameAccount, _] = anchor.web3.PublicKey.findProgramAddressSync(
        [
          Buffer.from("chess_game"),
          integratorId.toBuffer(),
          gameId.toArrayLike(Buffer, "le", 8),
        ],
        program.programId
      );

      const [gameAuthority, __] = findGameAuthorityPDA();

      const [tokenVault, ___] = findTokenVaultPDA(tokenMint, gameAccount);

      const [moveHistory, ____] = findMoveHistoryPDA(gameAccount);

      // Try to create a game with excessive entry fee (more than 10 SOL)
      const excessiveEntryFee = TEST.MAX_ENTRY_FEE.add(new BN(1));

      try {
        await program.methods
          .createGame(excessiveEntryFee, null, false, true)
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

        assert.fail("Should reject excessive entry fee");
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

  describe("Game Initial State", () => {
    let gameAccount: PublicKey;
    let gameData: any;

    before(async () => {
      // Create a standard game for testing initial state
      const integratorData = await program.account.integratorConfig.fetch(
        integratorConfig
      );
      const gameId = new BN(integratorData.nextGameId.toString());

      // Find PDAs
      [gameAccount] = anchor.web3.PublicKey.findProgramAddressSync(
        [
          Buffer.from("chess_game"),
          integratorId.toBuffer(),
          gameId.toArrayLike(Buffer, "le", 8),
        ],
        program.programId
      );

      const [gameAuthority] = findGameAuthorityPDA();

      const [tokenVault] = findTokenVaultPDA(tokenMint, gameAccount);

      const [moveHistory] = findMoveHistoryPDA(gameAccount);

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

      // Fetch the game data
      gameData = await program.account.gameAccount.fetch(gameAccount);
    });

    it("should initialize castling rights correctly", () => {
      assert.equal(
        gameData.castlingRights.whiteKingside,
        true,
        "White kingside castling should be enabled"
      );
      assert.equal(
        gameData.castlingRights.whiteQueenside,
        true,
        "White queenside castling should be enabled"
      );
      assert.equal(
        gameData.castlingRights.blackKingside,
        true,
        "Black kingside castling should be enabled"
      );
      assert.equal(
        gameData.castlingRights.blackQueenside,
        true,
        "Black queenside castling should be enabled"
      );
    });

    it("should set up king positions correctly", () => {
      assert.equal(
        gameData.kingWhiteSquare,
        4,
        "White king should be at e1 (index 4)"
      );
      assert.equal(
        gameData.kingBlackSquare,
        60,
        "Black king should be at e8 (index 60)"
      );
    });

    it("should set up move counters correctly", () => {
      assert.equal(gameData.moveCount, 0, "Move count should be 0");
      assert.equal(gameData.halfmoveClock, 0, "Halfmove clock should be 0");
      assert.equal(gameData.fullmoveNumber, 1, "Fullmove number should be 1");
    });

    it("should have no en passant square initially", () => {
      assert.isNull(
        gameData.enPassantSquare,
        "En passant square should be null"
      );
    });

    it("should have no draw offers initially", () => {
      assert.equal(
        gameData.drawOfferPending,
        false,
        "No draw offers should be pending"
      );
      assert.isNull(
        gameData.drawOfferedBy,
        "No player should have offered a draw"
      );
      assert.isNull(
        gameData.drawOfferedAt,
        "Draw offer timestamp should be null"
      );
    });
  });

  describe("Token Vault Balance Verification", () => {
    let gameAccount: PublicKey;
    let tokenVault: PublicKey;
    let gameData: anchor.IdlAccounts<Chess>["gameAccount"];
    const entryFee = new BN(5 * 10 ** 9); // 10 token as entry fee

    beforeEach(async () => {
      // Create a standard game for testing initial state
      const integratorData = await program.account.integratorConfig.fetch(
        integratorConfig
      );
      const gameId = new BN(integratorData.nextGameId.toString());

      [gameAccount] = findGamePDA(integratorId, gameId);

      const [gameAuthority] = findGameAuthorityPDA();

      [tokenVault] = findTokenVaultPDA(tokenMint, gameAccount);

      const [moveHistory] = findMoveHistoryPDA(gameAccount);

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

      gameData = await program.account.gameAccount.fetch(gameAccount);
    });

    it("should correctly transfer entry fee to token vault when creating a game", async () => {
      const vaultBalance = await connection.getTokenAccountBalance(tokenVault);

      assert.equal(
        vaultBalance.value.amount,
        entryFee.toString(),
        "Token vault should contain exactly the entry fee amount"
      );

      // Verify player's balance was reduced by entry fee
      const finalPlayerBalance = await connection.getTokenAccountBalance(
        playerWhiteTokenAccount
      );
      const expectedBalance = new BN(initialPlayerBalance.amount)
        .sub(entryFee)
        .toString();

      assert.equal(
        finalPlayerBalance.value.amount,
        expectedBalance,
        "Player's token balance should be reduced by entry fee amount"
      );

      // Verify game account reflects the correct deposit
      const gameData = await program.account.gameAccount.fetch(gameAccount);
      assert.equal(
        gameData.whiteDeposit.toString(),
        entryFee.toString(),
        "White deposit should match entry fee"
      );
      assert.equal(
        gameData.totalDeposited.toString(),
        entryFee.toString(),
        "Total deposited should match entry fee"
      );
      assert.equal(
        gameData.totalPrizePool.toString(),
        entryFee.toString(),
        "Total prize pool should match entry fee"
      );
    });

    it("should correctly update token vault when black player joins with entry fee", async () => {
      const [gameAuthority] = findGameAuthorityPDA();
      const [moveHistory] = findMoveHistoryPDA(gameAccount);

      // Get initial token balance for black player
      const initialBlackBalance = await connection.getTokenAccountBalance(
        playerBlackTokenAccount
      );

      // Get current vault balance before black player joins
      const initialVaultBalance = await connection.getTokenAccountBalance(
        tokenVault
      );

      // Join game as black player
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

      // Verify token vault balance increased by entry fee
      const finalVaultBalance = await connection.getTokenAccountBalance(
        tokenVault
      );
      const expectedVaultBalance = new BN(initialVaultBalance.value.amount)
        .add(entryFee)
        .toString();

      assert.equal(
        finalVaultBalance.value.amount,
        expectedVaultBalance,
        "Token vault balance should increase by entry fee amount"
      );

      // Verify black player's balance was reduced by entry fee
      const finalBlackBalance = await connection.getTokenAccountBalance(
        playerBlackTokenAccount
      );
      const expectedBlackBalance = new BN(initialBlackBalance.value.amount)
        .sub(entryFee)
        .toString();

      assert.equal(
        finalBlackBalance.value.amount,
        expectedBlackBalance,
        "Black player's token balance should be reduced by entry fee amount"
      );

      // Verify game account reflects the correct deposits
      const gameData = await program.account.gameAccount.fetch(gameAccount);
      assert.equal(
        gameData.blackDeposit.toString(),
        entryFee.toString(),
        "Black deposit should match entry fee"
      );
      assert.equal(
        gameData.totalDeposited.toString(),
        (entryFee.toNumber() * 2).toString(),
        "Total deposited should be twice the entry fee"
      );
      assert.equal(
        gameData.totalPrizePool.toString(),
        (entryFee.toNumber() * 2).toString(),
        "Total prize pool should be twice the entry fee"
      );
      assert.isTrue(
        gameData.playerBlackDeposited,
        "Black player should be marked as deposited"
      );
    });

    it("should verify vault balance matches the sum of all deposits", async () => {
      const [gameAuthority] = findGameAuthorityPDA();

      // Create a new game with a different entry fee
      const halfEntryFee = entryFee.div(new BN(2));

      // Get the next game ID
      const integratorData = await program.account.integratorConfig.fetch(
        integratorConfig
      );
      const newGameId = new BN(integratorData.nextGameId.toString());

      // Find PDAs for new game
      const [newGameAccount] = findGamePDA(integratorId, newGameId);
      const [newTokenVault] = findTokenVaultPDA(tokenMint, newGameAccount);
      const [newMoveHistory] = findMoveHistoryPDA(newGameAccount);

      // Create game with half entry fee
      await program.methods
        .createGame(halfEntryFee, null, false, true)
        .accountsPartial({
          creator: playerWhite.publicKey,
          integratorConfig,
          gameAuthority,
          gameAccount: newGameAccount,
          tokenMint,
          creatorTokenAccount: playerWhiteTokenAccount,
          tokenVault: newTokenVault,
          moveHistory: newMoveHistory,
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
          gameAccount: newGameAccount,
          gameAuthority,
          tokenMint,
          playerTokenAccount: playerBlackTokenAccount,
          tokenVault: newTokenVault,
          moveHistory: newMoveHistory,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([playerBlack])
        .rpc();

      // Verify game account data
      const gameData = await program.account.gameAccount.fetch(newGameAccount);

      // Verify vault balance matches what's recorded in the game account
      const vaultBalance = await connection.getTokenAccountBalance(
        newTokenVault
      );
      const expectedVaultBalance = new BN(
        gameData.totalDeposited.toString()
      ).toString();

      assert.equal(
        vaultBalance.value.amount,
        expectedVaultBalance,
        "Token vault balance should match the total deposited amount"
      );

      assert.equal(
        gameData.whiteDeposit.toString(),
        halfEntryFee.toString(),
        "White deposit should match half entry fee"
      );

      assert.equal(
        gameData.blackDeposit.toString(),
        halfEntryFee.toString(),
        "Black deposit should match half entry fee"
      );

      assert.equal(
        gameData.totalDeposited.toString(),
        halfEntryFee.mul(new BN(2)).toString(),
        "Total deposited should be the sum of white and black deposits"
      );

      assert.equal(
        gameData.totalPrizePool.toString(),
        halfEntryFee.mul(new BN(2)).toString(),
        "Total prize pool should equal total deposits"
      );
    });

    it("should handle game creation with zero entry fee correctly", async () => {
      // Get the next game ID
      const [gameAuthority] = findGameAuthorityPDA();
      const integratorData = await program.account.integratorConfig.fetch(
        integratorConfig
      );
      const zeroFeeGameId = new BN(integratorData.nextGameId.toString());

      // Find PDAs for zero fee game
      const [zeroFeeGameAccount] = findGamePDA(integratorId, zeroFeeGameId);
      const [zeroFeeTokenVault] = findTokenVaultPDA(
        tokenMint,
        zeroFeeGameAccount
      );
      const [zeroFeeMoveHistory] = findMoveHistoryPDA(zeroFeeGameAccount);

      // Create game with zero entry fee
      await program.methods
        .createGame(new BN(0), null, false, true)
        .accountsPartial({
          creator: playerWhite.publicKey,
          integratorConfig,
          gameAuthority,
          gameAccount: zeroFeeGameAccount,
          tokenMint,
          creatorTokenAccount: playerWhiteTokenAccount,
          tokenVault: zeroFeeTokenVault,
          moveHistory: zeroFeeMoveHistory,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([playerWhite])
        .rpc();

      // Verify vault balance is zero
      const vaultBalance = await connection.getTokenAccountBalance(
        zeroFeeTokenVault
      );
      assert.equal(
        vaultBalance.value.amount,
        "0",
        "Token vault should have zero balance for zero entry fee game"
      );

      // Verify game account data
      const gameData = await program.account.gameAccount.fetch(
        zeroFeeGameAccount
      );
      assert.equal(
        gameData.whiteDeposit.toString(),
        "0",
        "White deposit should be zero"
      );
      assert.equal(
        gameData.totalDeposited.toString(),
        "0",
        "Total deposited should be zero"
      );
      assert.equal(
        gameData.totalPrizePool.toString(),
        "0",
        "Total prize pool should be zero"
      );
      assert.equal(
        gameData.playerWhiteDeposited,
        false,
        "White player should not be marked as deposited"
      );
    });
  });
});
