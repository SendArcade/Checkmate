import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import {
  PublicKey,
  Keypair,
  Transaction,
  SystemProgram,
} from "@solana/web3.js";
import {
  MINT_SIZE,
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  createInitializeMint2Instruction,
  createMintToInstruction,
  getAssociatedTokenAddressSync,
  getMinimumBalanceForRentExemptMint,
} from "@solana/spl-token";
import { Chess } from "../target/types/chess";
import { ChessTestUtils, TestGameData } from "./utils";
import { assert } from "chai";

describe("chess", () => {
  // Configure the client to use the local cluster.
  // anchor.setProvider(anchor.AnchorProvider.env());
  // const program = anchor.workspace.chess as Program<Chess>;

  // Configure the client to use the local cluster
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.chess as Program<Chess>;

  const utils = new ChessTestUtils(program, provider);

  // Test keypairs
  let authority: Keypair;
  let playerWhite: Keypair;
  let playerBlack: Keypair;

  // Test accounts
  let gameRegistryPDA: PublicKey;
  let gameAccounts: any;
  let testGameData: TestGameData;

  let mint = Keypair.generate();

  before(async () => {
    // Generate test keypairs
    authority = ChessTestUtils.generateKeypair();
    playerWhite = ChessTestUtils.generateKeypair();
    playerBlack = ChessTestUtils.generateKeypair();

    // Airdrop SOL to test accounts
    await utils.airdropSol(authority, 10);
    await utils.airdropSol(playerWhite, 10);
    await utils.airdropSol(playerBlack, 10);

    // Get PDAs
    [gameRegistryPDA] = utils.getGameRegistryPDA();

    // Create test game data
    testGameData = ChessTestUtils.createTestGameData();

    // mint
    const tx = new Transaction().add(
      SystemProgram.createAccount({
        fromPubkey: provider.publicKey,
        newAccountPubkey: mint.publicKey,
        lamports: await getMinimumBalanceForRentExemptMint(provider.connection),
        space: MINT_SIZE,
        programId: TOKEN_PROGRAM_ID,
      }),
      createInitializeMint2Instruction(
        mint.publicKey,
        6,
        provider.publicKey,
        null,
        TOKEN_PROGRAM_ID
      ),
      // player white ata
      createAssociatedTokenAccountIdempotentInstruction(
        provider.publicKey,
        getAssociatedTokenAddressSync(
          mint.publicKey,
          playerWhite.publicKey,
          false,
          TOKEN_PROGRAM_ID
        ),
        playerWhite.publicKey,
        mint.publicKey,
        TOKEN_PROGRAM_ID
      ),
      createAssociatedTokenAccountIdempotentInstruction(
        provider.publicKey,
        getAssociatedTokenAddressSync(
          mint.publicKey,
          playerBlack.publicKey,
          false,
          TOKEN_PROGRAM_ID
        ),
        playerBlack.publicKey,
        mint.publicKey,
        TOKEN_PROGRAM_ID
      ),
      createMintToInstruction(
        mint.publicKey,
        getAssociatedTokenAddressSync(
          mint.publicKey,
          playerWhite.publicKey,
          false,
          TOKEN_PROGRAM_ID
        ),
        provider.publicKey,
        1_000_000_000,
        [],
        TOKEN_PROGRAM_ID
      ),
      createMintToInstruction(
        mint.publicKey,
        getAssociatedTokenAddressSync(
          mint.publicKey,
          playerBlack.publicKey,
          false,
          TOKEN_PROGRAM_ID
        ),
        provider.publicKey,
        1_000_000_000,
        [],
        TOKEN_PROGRAM_ID
      )
    );

    await provider.sendAndConfirm(tx, [mint]);
  });

  // init
  describe("Initialize Program", () => {
    it("Should initialize the chess game program successfully", async () => {
      try {
        // Call initialize_program
        await program.methods
          .initialize()
          .accountsPartial({
            authority: provider.publicKey,
            gameRegistry: gameRegistryPDA,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          // .signers([authority])
          .rpc();

        // Fetch and verify game registry state
        const gameRegistry = await utils.fetchGameRegistry(gameRegistryPDA);

        assert.equal(
          gameRegistry.totalGamesCreated.toNumber(),
          0,
          "Total games should be 0"
        );
        assert.equal(
          gameRegistry.activeGamesCount,
          0,
          "Active games should be 0"
        );
        assert.equal(
          gameRegistry.totalVolume.toNumber(),
          0,
          "Total volume should be 0"
        );
        assert.equal(
          gameRegistry.platformFeesCollected.toNumber(),
          0,
          "Platform fees should be 0"
        );
        assert.equal(
          gameRegistry.nextGameId.toNumber(),
          1,
          "Next game ID should be 1"
        );
        assert.isNumber(
          gameRegistry.registryBump,
          "Registry bump should be a number"
        );

        console.log("✅ Program initialized successfully");
        console.log(`   Game Registry: ${gameRegistryPDA.toString()}`);
        console.log(`   Next Game ID: ${gameRegistry.nextGameId.toNumber()}`);
      } catch (error) {
        console.error("❌ Initialize program failed:", error);
        throw error;
      }
    });

    it("Should fail to initialize program twice", async () => {
      try {
        // Attempt to initialize again (should fail)
        await program.methods
          .initialize()
          .accountsPartial({
            authority: authority.publicKey,
            gameRegistry: gameRegistryPDA,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([authority])
          .rpc();

        assert.fail("Should have failed to initialize program twice");
      } catch (error) {
        // Expected to fail - account already exists
        assert.include(
          error.toString(),
          "already in use",
          "Should fail with account already exists error"
        );
        console.log("✅ Correctly prevented double initialization");
      }
    });
  });

  describe("Create Game", () => {
    it("Should create a new chess game successfully", async () => {
      try {
        // Get game accounts for the first game
        gameAccounts = utils.getGamePDAs(testGameData.gameId);

        const initialBalance = await utils.getAccountBalanceLamports(
          playerWhite.publicKey
        );

        // Call create_game
        const tx = await program.methods
          .createGame(
            new anchor.BN(testGameData.entryFee),
            testGameData.timeControl,
            testGameData.ratedGame,
            testGameData.allowDrawOffers
          )
          .accountsPartial({
            creator: playerWhite.publicKey,
            gameRegistry: gameAccounts.gameRegistry,
            gameAccount: gameAccounts.gameAccount,
            gameEscrow: gameAccounts.gameEscrow,
            tokenMint: mint.publicKey,
            tokenVault: PublicKey.findProgramAddressSync(
              [
                Buffer.from("token_vault"),
                mint.publicKey.toBuffer(),
                gameAccounts.gameAccount.toBuffer(),
              ],
              program.programId
            )[0],
            moveHistory: gameAccounts.moveHistory,
            systemProgram: anchor.web3.SystemProgram.programId,
            tokenProgram: TOKEN_PROGRAM_ID,
          })
          .signers([playerWhite])
          .rpc();

        console.log("Transaction signature:", tx);

        // Verify game account state
        const gameAccount = await utils.fetchGameAccount(
          gameAccounts.gameAccount
        );

        assert.equal(
          gameAccount.gameId.toNumber(),
          testGameData.gameId,
          "Game ID should match"
        );
        ChessTestUtils.assertPublicKeysEqual(
          gameAccount.playerWhite,
          playerWhite.publicKey,
          "Player white should match"
        );
        assert.isNull(
          gameAccount.playerBlack,
          "Player black should be null initially"
        );
        assert.isTrue(
          gameAccount.playerWhiteDeposited,
          "Player white should be marked as deposited"
        );
        assert.isFalse(
          gameAccount.playerBlackDeposited,
          "Player black should not be deposited yet"
        );
        assert.equal(
          gameAccount.entryFee.toNumber(),
          testGameData.entryFee,
          "Entry fee should match"
        );
        assert.equal(
          gameAccount.totalPrizePool.toNumber(),
          testGameData.entryFee,
          "Prize pool should equal entry fee"
        );
        assert.isTrue(gameAccount.ratedGame, "Should be marked as rated game");
        assert.isTrue(gameAccount.allowDrawOffers, "Should allow draw offers");

        // Verify game status
        assert.deepEqual(
          gameAccount.gameStatus,
          { waitingForPlayer: {} },
          "Game status should be waiting for player"
        );
        assert.deepEqual(
          gameAccount.currentTurn,
          { white: {} },
          "Current turn should be white"
        );
        assert.deepEqual(
          gameAccount.gameResult,
          { none: {} },
          "Game result should be none"
        );

        // Verify board state
        const boardState = gameAccount.boardState;
        assert.isTrue(
          ChessTestUtils.validateInitialBoard(boardState),
          "Board should be in initial position"
        );

        // Verify escrow state
        const gameEscrow = await utils.fetchGameEscrow(gameAccounts.gameEscrow);
        ChessTestUtils.assertPublicKeysEqual(
          gameEscrow.gameAccount,
          gameAccounts.gameAccount,
          "Escrow should reference correct game"
        );
        assert.equal(
          gameEscrow.whiteDeposit.toNumber(),
          testGameData.entryFee,
          "White deposit should match entry fee"
        );
        assert.equal(
          gameEscrow.blackDeposit.toNumber(),
          0,
          "Black deposit should be 0"
        );
        assert.equal(
          gameEscrow.totalDeposited.toNumber(),
          testGameData.entryFee,
          "Total deposited should match"
        );
        assert.isFalse(gameEscrow.isLocked, "Escrow should not be locked yet");

        // Verify move history
        // const moveHistory = await utils.fetchMoveHistory(
        //   gameAccounts.moveHistory
        // );
        // ChessTestUtils.assertPublicKeysEqual(
        //   moveHistory.gameAccount,
        //   gameAccounts.gameAccount,
        //   "Move history should reference correct game"
        // );
        // assert.equal(
        //   moveHistory.moves.length,
        //   0,
        //   "Should have no moves initially"
        // );
        // assert.equal(
        //   moveHistory.pgnNotation,
        //   "1. ",
        //   "PGN notation should be initialized"
        // );

        // Verify registry was updated
        const gameRegistry = await utils.fetchGameRegistry(
          gameAccounts.gameRegistry
        );
        assert.equal(
          gameRegistry.totalGamesCreated.toNumber(),
          1,
          "Total games should be 1"
        );
        assert.equal(
          gameRegistry.activeGamesCount,
          1,
          "Active games should be 1"
        );
        assert.equal(
          gameRegistry.totalVolume.toNumber(),
          testGameData.entryFee,
          "Total volume should include entry fee"
        );
        assert.equal(
          gameRegistry.nextGameId.toNumber(),
          2,
          "Next game ID should be 2"
        );

        // Verify player balance decreased by entry fee + rent
        // const finalBalance = await utils.getAccountBalanceLamports(
        //   playerWhite.publicKey
        // );
        // const balanceDiff = initialBalance - finalBalance;
        // assert.isAbove(
        //   balanceDiff,
        //   testGameData.entryFee,
        //   "Balance should decrease by at least entry fee"
        // );

        console.log("✅ Game created successfully");
        console.log(`   Game ID: ${gameAccount.gameId.toNumber()}`);
        console.log(
          `   Entry Fee: ${gameAccount.entryFee.toNumber()} lamports`
        );
        console.log(
          `   Prize Pool: ${gameAccount.totalPrizePool.toNumber()} lamports`
        );
        console.log(`   Game Account: ${gameAccounts.gameAccount.toString()}`);
      } catch (error) {
        console.error("❌ Create game failed:", error);
        throw error;
      }
    });

    it.skip("Should create a free game (0 entry fee)", async () => {
      try {
        const freeGameData = ChessTestUtils.createFreeGameData({ gameId: 2 });
        const freeGameAccounts = utils.getGamePDAs(freeGameData.gameId);

        await program.methods
          .createGame(
            new anchor.BN(0), // Free game
            null, // No time control
            false, // Not rated
            true
          )
          .accountsPartial({
            creator: playerWhite.publicKey,
            gameRegistry: freeGameAccounts.gameRegistry,
            gameAccount: freeGameAccounts.gameAccount,
            gameEscrow: freeGameAccounts.gameEscrow,
            moveHistory: freeGameAccounts.moveHistory,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([playerWhite])
          .rpc();

        const gameAccount = await utils.fetchGameAccount(
          freeGameAccounts.gameAccount
        );
        assert.equal(
          gameAccount.entryFee.toNumber(),
          0,
          "Entry fee should be 0"
        );
        assert.equal(
          gameAccount.totalPrizePool.toNumber(),
          0,
          "Prize pool should be 0"
        );
        assert.isFalse(gameAccount.ratedGame, "Should not be rated");

        console.log("✅ Free game created successfully");
      } catch (error) {
        console.error("❌ Create free game failed:", error);
        throw error;
      }
    });
  });

  // -----------------------------------------
  describe.skip("Join Game", () => {
    it("Should allow second player to join the game", async () => {
      try {
        const initialBlackBalance = await utils.getAccountBalanceLamports(
          playerBlack.publicKey
        );

        // Call join_game
        await program.methods
          .joinGame()
          .accountsPartial({
            joiner: playerBlack.publicKey,
            gameRegistry: gameAccounts.gameRegistry,
            gameAccount: gameAccounts.gameAccount,
            gameEscrow: gameAccounts.gameEscrow,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([playerBlack])
          .rpc();

        // Verify game account state after join
        const gameAccount = await utils.fetchGameAccount(
          gameAccounts.gameAccount
        );

        ChessTestUtils.assertPublicKeysEqual(
          gameAccount.playerWhite,
          playerWhite.publicKey,
          "Player white should remain the same"
        );
        ChessTestUtils.assertPublicKeysEqual(
          gameAccount.playerBlack,
          playerBlack.publicKey,
          "Player black should be set"
        );
        assert.isTrue(
          gameAccount.playerWhiteDeposited,
          "Player white should still be deposited"
        );
        assert.isTrue(
          gameAccount.playerBlackDeposited,
          "Player black should now be deposited"
        );

        // Game should now be in progress
        assert.deepEqual(
          gameAccount.gameStatus,
          { inProgress: {} },
          "Game status should be in progress"
        );
        assert.isNotNull(gameAccount.startedAt, "Started time should be set");
        assert.isNotNull(
          gameAccount.lastMoveAt,
          "Last move time should be set"
        );

        // Verify escrow state after join
        const gameEscrow = await utils.fetchGameEscrow(gameAccounts.gameEscrow);
        assert.equal(
          gameEscrow.blackDeposit.toNumber(),
          testGameData.entryFee,
          "Black deposit should match entry fee"
        );
        assert.equal(
          gameEscrow.totalDeposited.toNumber(),
          testGameData.entryFee * 2,
          "Total deposited should be double entry fee"
        );
        assert.isTrue(
          gameEscrow.isLocked,
          "Escrow should be locked after game starts"
        );

        // Verify black player balance decreased
        const finalBlackBalance = await utils.getAccountBalanceLamports(
          playerBlack.publicKey
        );
        const balanceDiff = initialBlackBalance - finalBlackBalance;
        // assert.isAbove(
        //   balanceDiff,
        //   testGameData.entryFee,
        //   "Black player balance should decrease by at least entry fee"
        // );

        // Verify prize pool doubled
        assert.equal(
          gameAccount.totalPrizePool.toNumber(),
          testGameData.entryFee * 2,
          "Prize pool should double"
        );

        console.log("✅ Player joined game successfully");
        console.log(`   White Player: ${gameAccount.playerWhite.toString()}`);
        console.log(`   Black Player: ${gameAccount.playerBlack.toString()}`);
        console.log(
          `   Total Prize Pool: ${gameAccount.totalPrizePool.toNumber()} lamports`
        );
        console.log(`   Game Status: In Progress`);
      } catch (error) {
        console.error("❌ Join game failed:", error);
        throw error;
      }
    });

    it.skip("Should fail when player tries to join their own game", async () => {
      try {
        await program.methods
          .joinGame()
          .accountsPartial({
            joiner: playerWhite.publicKey, // Same as creator
            gameRegistry: gameAccounts.gameRegistry,
            gameAccount: gameAccounts.gameAccount,
            gameEscrow: gameAccounts.gameEscrow,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([playerWhite])
          .rpc();

        assert.fail("Should have failed to join own game");
      } catch (error) {
        assert.include(
          error.toString(),
          "CannotJoinOwnGame",
          "Should fail with cannot join own game error"
        );
        console.log("✅ Correctly prevented self-joining");
      }
    });

    it("Should fail when trying to join a full game", async () => {
      try {
        const thirdPlayer = ChessTestUtils.generateKeypair();
        await utils.airdropSol(thirdPlayer);

        await program.methods
          .joinGame()
          .accountsPartial({
            joiner: thirdPlayer.publicKey,
            gameRegistry: gameAccounts.gameRegistry,
            gameAccount: gameAccounts.gameAccount,
            gameEscrow: gameAccounts.gameEscrow,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([thirdPlayer])
          .rpc();

        assert.fail("Should have failed to join full game");
      } catch (error) {
        assert.include(
          error.toString(),
          "GameNotWaiting",
          "Should fail with game not waiting error"
        );
        console.log("✅ Correctly prevented joining full game");
      }
    });
  });

  // -----------------------------------------
  describe.skip("Make Move", () => {
    it("Should allow white player to make the first move", async () => {
      try {
        // White plays e2-e4 (pawn move)
        const fromSquare = ChessTestUtils.squareToIndex("e2");
        const toSquare = ChessTestUtils.squareToIndex("e4");

        // Get board state before move
        const gameAccountBefore = await utils.fetchGameAccount(
          gameAccounts.gameAccount
        );
        const boardBefore = [...gameAccountBefore.boardState]; // Create copy

        // Display board before move
        ChessTestUtils.displayBoard(
          boardBefore,
          "📋 Board State BEFORE White's Move:"
        );

        // Display the move being made
        const movingPiece = ChessTestUtils.getPieceName(
          boardBefore[fromSquare]
        );
        const capturedPiece =
          boardBefore[toSquare] !== 0
            ? ChessTestUtils.getPieceName(boardBefore[toSquare])
            : undefined;

        ChessTestUtils.displayMove(
          1,
          "White",
          "e2",
          "e4",
          movingPiece,
          capturedPiece
        );

        await program.methods
          .makeMove(fromSquare, toSquare, null) // No promotion
          .accountsPartial({
            player: playerWhite.publicKey,
            gameAccount: gameAccounts.gameAccount,
            // moveHistory: gameAccounts.moveHistory,
          })
          .signers([playerWhite])
          .rpc();

        // Get board state after move
        const gameAccount = await utils.fetchGameAccount(
          gameAccounts.gameAccount
        );
        const boardAfter = [...gameAccount.boardState]; // Create copy

        // Display board after move
        ChessTestUtils.displayBoard(
          boardAfter,
          "📋 Board State AFTER White's Move:"
        );

        // Show the changes
        ChessTestUtils.compareBoardStates(boardBefore, boardAfter);

        // // Verify game state after move
        // assert.equal(gameAccount.moveCount, 1, "Move count should be 1");
        // assert.deepEqual(
        //   gameAccount.currentTurn,
        //   { black: {} },
        //   "Current turn should be black"
        // );
        // assert.equal(
        //   gameAccount.halfmoveClock,
        //   0,
        //   "Halfmove clock should reset for pawn move"
        // );
        // assert.equal(
        //   gameAccount.fullmoveNumber,
        //   1,
        //   "Fullmove number should still be 1"
        // );

        // // Verify board state changed
        // const boardState = gameAccount.boardState;
        // assert.equal(
        //   boardState[fromSquare],
        //   0,
        //   "Source square should be empty"
        // );
        // assert.equal(
        //   boardState[toSquare],
        //   0x11,
        //   "Destination should have white pawn"
        // );

        // // Verify last move recorded
        // const lastMove = gameAccount.lastMove;
        // assert.isNotNull(lastMove, "Last move should be recorded");
        // assert.equal(
        //   lastMove.fromSquare,
        //   fromSquare,
        //   "Last move from square should match"
        // );
        // assert.equal(
        //   lastMove.toSquare,
        //   toSquare,
        //   "Last move to square should match"
        // );

        // // Verify move history
        // const moveHistory = await utils.fetchMoveHistory(
        //   gameAccounts.moveHistory
        // );
        // assert.equal(
        //   moveHistory.moves.length,
        //   1,
        //   "Should have one move in history"
        // );

        // const move = moveHistory.moves[0];
        // assert.equal(
        //   move.fromSquare,
        //   fromSquare,
        //   "Move from square should match"
        // );
        // assert.equal(move.toSquare, toSquare, "Move to square should match");
        // assert.deepEqual(
        //   move.pieceMoved,
        //   { pawn: {} },
        //   "Piece moved should be pawn"
        // );
        // assert.isNull(move.capturedPiece, "No piece should be captured");
        // assert.equal(move.moveNotation, "e4", "Move notation should be e4");

        // console.log("\n✅ First move made successfully");
        // console.log(`   Move: e2-e4`);
        // console.log(`   Move Count: ${gameAccount.moveCount}`);
        // console.log(`   Current Turn: Black`);
        // console.log(`   Move Notation: ${move.moveNotation}`);
      } catch (error) {
        console.error("❌ Make move failed:", error);
        throw error;
      }
    });

    it("Should allow black player to respond", async () => {
      try {
        // Black plays e7-e5
        const fromSquare = ChessTestUtils.squareToIndex("e7");
        const toSquare = ChessTestUtils.squareToIndex("e5");

        // Get board state before move
        const gameAccountBefore = await utils.fetchGameAccount(
          gameAccounts.gameAccount
        );
        const boardBefore = [...gameAccountBefore.boardState]; // Create copy

        // Display board before move
        ChessTestUtils.displayBoard(
          boardBefore,
          "📋 Board State BEFORE Black's Move:"
        );

        // Display the move being made
        const movingPiece = ChessTestUtils.getPieceName(
          boardBefore[fromSquare]
        );
        const capturedPiece =
          boardBefore[toSquare] !== 0
            ? ChessTestUtils.getPieceName(boardBefore[toSquare])
            : undefined;
        ChessTestUtils.displayMove(
          2,
          "Black",
          "e7",
          "e5",
          movingPiece,
          capturedPiece
        );

        await program.methods
          .makeMove(fromSquare, toSquare, null)
          .accountsPartial({
            player: playerBlack.publicKey,
            gameAccount: gameAccounts.gameAccount,
            // moveHistory: gameAccounts.moveHistory,
          })
          .signers([playerBlack])
          .rpc();

        // Get board state after move
        const gameAccount = await utils.fetchGameAccount(
          gameAccounts.gameAccount
        );
        const boardAfter = [...gameAccount.boardState]; // Create copy

        // Display board after move
        ChessTestUtils.displayBoard(
          boardAfter,
          "📋 Board State AFTER Black's Move:"
        );

        // Show the changes
        ChessTestUtils.compareBoardStates(boardBefore, boardAfter);

        // assert.equal(gameAccount.moveCount, 2, "Move count should be 2");
        // assert.deepEqual(gameAccount.currentTurn, { white: {} }, "Current turn should be white again");
        // assert.equal(gameAccount.fullmoveNumber, 2, "Fullmove number should be 2 after black's move");

        // const moveHistory = await utils.fetchMoveHistory(gameAccounts.moveHistory);
        // assert.equal(moveHistory.moves.length, 2, "Should have two moves in history");

        // console.log("\n✅ Black player responded successfully");
        // console.log(`   Move: e7-e5`);
        // console.log(`   Move Count: ${gameAccount.moveCount}`);
        // console.log(`   Current Turn: White`);
      } catch (error) {
        console.error("❌ Black move failed:", error);
        throw error;
      }
    });

    it("Should allow white player to develop a knight", async () => {
      try {
        // White plays Ng1-f3 (knight development)
        const fromSquare = ChessTestUtils.squareToIndex("g1");
        const toSquare = ChessTestUtils.squareToIndex("f3");

        // Get board state before move
        const gameAccountBefore = await utils.fetchGameAccount(
          gameAccounts.gameAccount
        );
        const boardBefore = [...gameAccountBefore.boardState]; // Create copy

        // Display board before move
        ChessTestUtils.displayBoard(
          boardBefore,
          "📋 Board State BEFORE White's Knight Move:"
        );

        // Display the move being made
        const movingPiece = ChessTestUtils.getPieceName(
          boardBefore[fromSquare]
        );
        const capturedPiece =
          boardBefore[toSquare] !== 0
            ? ChessTestUtils.getPieceName(boardBefore[toSquare])
            : undefined;
        ChessTestUtils.displayMove(
          3,
          "White",
          "g1",
          "f3",
          movingPiece,
          capturedPiece
        );

        await program.methods
          .makeMove(fromSquare, toSquare, null)
          .accountsPartial({
            player: playerWhite.publicKey,
            gameAccount: gameAccounts.gameAccount,
            // moveHistory: gameAccounts.moveHistory,
          })
          .signers([playerWhite])
          .rpc();

        // Get board state after move
        const gameAccount = await utils.fetchGameAccount(
          gameAccounts.gameAccount
        );
        const boardAfter = [...gameAccount.boardState]; // Create copy

        // Display board after move
        ChessTestUtils.displayBoard(
          boardAfter,
          "📋 Board State AFTER White's Knight Move:"
        );

        // Show the changes
        ChessTestUtils.compareBoardStates(boardBefore, boardAfter);

        // Verify knight moved correctly
        // assert.equal(gameAccount.boardState[fromSquare], 0, "Source square should be empty");
        // assert.equal(gameAccount.boardState[toSquare], 0x12, "Destination should have white knight");

        // assert.equal(gameAccount.moveCount, 3, "Move count should be 3");
        // assert.deepEqual(gameAccount.currentTurn, { black: {} }, "Current turn should be black");

        // const moveHistory = await utils.fetchMoveHistory(gameAccounts.moveHistory);
        // assert.equal(moveHistory.moves.length, 3, "Should have three moves in history");

        // const lastMove = moveHistory.moves[2];
        // assert.equal(lastMove.moveNotation, "Nf3", "Move notation should be Nf3");

        // console.log("\n✅ White knight development successful");
        // console.log(`   Move: Ng1-f3`);
        // console.log(`   Move Count: ${gameAccount.moveCount}`);
        // console.log(`   Move Notation: ${lastMove.moveNotation}`);
      } catch (error) {
        console.error("❌ Knight move failed:", error);
        throw error;
      }
    });

    it("Should allow black player to develop a knight", async () => {
      try {
        const fromSquare = ChessTestUtils.squareToIndex("g8");
        const toSquare = ChessTestUtils.squareToIndex("f6");

        // Get board state before move
        const gameAccountBefore = await utils.fetchGameAccount(
          gameAccounts.gameAccount
        );
        const boardBefore = [...gameAccountBefore.boardState]; // Create copy

        // Display board before move
        ChessTestUtils.displayBoard(
          boardBefore,
          "📋 Board State BEFORE Black's Knight Move:"
        );

        // Display the move being made
        const movingPiece = ChessTestUtils.getPieceName(
          boardBefore[fromSquare]
        );
        const capturedPiece =
          boardBefore[toSquare] !== 0
            ? ChessTestUtils.getPieceName(boardBefore[toSquare])
            : undefined;
        ChessTestUtils.displayMove(
          3,
          "Black",
          "g8",
          "f6",
          movingPiece,
          capturedPiece
        );

        await program.methods
          .makeMove(fromSquare, toSquare, null)
          .accountsPartial({
            player: playerBlack.publicKey,
            gameAccount: gameAccounts.gameAccount,
            // moveHistory: gameAccounts.moveHistory,
          })
          .signers([playerBlack])
          .rpc();

        // Get board state after move
        const gameAccount = await utils.fetchGameAccount(
          gameAccounts.gameAccount
        );
        const boardAfter = [...gameAccount.boardState]; // Create copy

        // Display board after move
        ChessTestUtils.displayBoard(
          boardAfter,
          "📋 Board State AFTER Black's Knight Move:"
        );

        // Show the changes
        ChessTestUtils.compareBoardStates(boardBefore, boardAfter);
      } catch (error) {
        console.error("❌ Knight move failed:", error);
        throw error;
      }
    });

    it("Should allow white player move knight", async () => {
      try {
        const fromSquare = ChessTestUtils.squareToIndex("f3");
        const toSquare = ChessTestUtils.squareToIndex("e5");

        // Get board state before move
        const gameAccountBefore = await utils.fetchGameAccount(
          gameAccounts.gameAccount
        );
        const boardBefore = [...gameAccountBefore.boardState]; // Create copy

        // Display board before move
        ChessTestUtils.displayBoard(
          boardBefore,
          "📋 Board State BEFORE White's Knight Move:"
        );

        // Display the move being made
        const movingPiece = ChessTestUtils.getPieceName(
          boardBefore[fromSquare]
        );
        const capturedPiece =
          boardBefore[toSquare] !== 0
            ? ChessTestUtils.getPieceName(boardBefore[toSquare])
            : undefined;
        ChessTestUtils.displayMove(
          3,
          "White",
          "f3",
          "e5",
          movingPiece,
          capturedPiece
        );

        await program.methods
          .makeMove(fromSquare, toSquare, null)
          .accountsPartial({
            player: playerWhite.publicKey,
            gameAccount: gameAccounts.gameAccount,
            // moveHistory: gameAccounts.moveHistory,
          })
          .signers([playerWhite])
          .rpc();

        // Get board state after move
        const gameAccount = await utils.fetchGameAccount(
          gameAccounts.gameAccount
        );
        const boardAfter = [...gameAccount.boardState]; // Create copy

        // Display board after move
        ChessTestUtils.displayBoard(
          boardAfter,
          "📋 Board State AFTER White's Knight Move:"
        );

        // Show the changes
        ChessTestUtils.compareBoardStates(boardBefore, boardAfter);
      } catch (error) {
        console.error("❌ Knight move failed:", error);
        throw error;
      }
    });
  });
});
