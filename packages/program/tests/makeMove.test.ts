import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PublicKey, Keypair, ComputeBudgetProgram } from "@solana/web3.js";
import { Chess } from "../target/types/chess";
import {
  createGameForTest,
  makeMove,
  setupTestEnvironmentWithConfig,
} from "./utils/setup";
import { createMoveFromAlgebraic } from "./utils/board";
import { PieceType, PlayerColor } from "./utils/constants";
import { assert } from "chai";
import {
  displayBoard,
  getPieceTypeValue,
  parsePlayerColor,
} from "./utils/helper";

describe("Make Move", () => {
  let program: Program<Chess>;
  let playerWhite: Keypair;
  let playerBlack: Keypair;
  let gameAccount: PublicKey;
  let moveHistory: PublicKey;
  let env: Awaited<ReturnType<typeof setupTestEnvironmentWithConfig>>;

  const computeUnitIxs = [
    ComputeBudgetProgram.setComputeUnitLimit({
      units: 1_000_000,
    }),
    ComputeBudgetProgram.setComputeUnitPrice({
      microLamports: 30,
    }),
  ];

  before(async () => {
    env = await setupTestEnvironmentWithConfig();
    program = env.program;
    playerWhite = env.playerWhite;
    playerBlack = env.playerBlack;
  });

  beforeEach(async () => {
    const gameData = await createGameForTest(env);
    gameAccount = gameData.gameAccount;
    moveHistory = gameData.moveHistory;
  });

  describe("Valid Moves", () => {
    it("should allow white to make the first move", async () => {
      // Make a standard opening move (e2 to e4)
      const move = createMoveFromAlgebraic("e2", "e4");

      await makeMove(program, playerWhite, gameAccount, moveHistory, move);

      // Fetch game state to verify the move
      const gameState = await program.account.gameAccount.fetch(gameAccount);

      // Verify that the board has been updated
      const fromSquare = gameState.boardState[move.fromSquare];
      const toSquare = gameState.boardState[move.toSquare];

      assert.equal(fromSquare, 0, "Source square should be empty after move");
      assert.equal(toSquare, 0x11, "Destination square should have white pawn");

      // Verify that it's now black's turn
      assert.equal(
        parsePlayerColor(gameState.currentTurn),
        PlayerColor.Black,
        "Turn should switch to black"
      );

      // Verify move count increased
      assert.equal(gameState.moveCount, 1, "Move count should be incremented");
    });

    it("should allow black to make a move after white", async () => {
      // First, make a move as white
      const whiteMove = createMoveFromAlgebraic("e2", "e4");
      await makeMove(program, playerWhite, gameAccount, moveHistory, whiteMove);

      // Now make a move as black
      const blackMove = createMoveFromAlgebraic("e7", "e5");
      await makeMove(program, playerBlack, gameAccount, moveHistory, blackMove);

      // Verify game state
      const gameState = await program.account.gameAccount.fetch(gameAccount);

      // Check board updates
      assert.equal(
        gameState.boardState[blackMove.fromSquare],
        0,
        "Source square should be empty"
      );
      assert.equal(
        gameState.boardState[blackMove.toSquare],
        0x21,
        "Destination should have black pawn"
      );

      // Verify it's white's turn again
      assert.equal(
        parsePlayerColor(gameState.currentTurn),
        PlayerColor.White,
        "Turn should switch back to white"
      );

      // Verify move count increased
      assert.equal(gameState.moveCount, 2, "Move count should be 2");
    });

    it("should allow knight moves", async () => {
      // Knight move: b1 to c3
      const move = createMoveFromAlgebraic("b1", "c3");

      await makeMove(program, playerWhite, gameAccount, moveHistory, move);

      // Verify the knight moved correctly
      const gameState = await program.account.gameAccount.fetch(gameAccount);
      assert.equal(
        gameState.boardState[move.fromSquare],
        0,
        "Source square should be empty"
      );
      assert.equal(
        gameState.boardState[move.toSquare],
        0x12,
        "Destination should have white knight"
      );
    });

    it("should allow bishop moves", async () => {
      // Make opening moves to clear the way for bishop
      await makeMove(
        program,
        playerWhite,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("e2", "e4")
      );

      await makeMove(
        program,
        playerBlack,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("e7", "e5")
      );

      // Bishop move: f1 to c4
      const move = createMoveFromAlgebraic("f1", "c4");

      await makeMove(program, playerWhite, gameAccount, moveHistory, move);

      // Verify the bishop moved correctly
      const gameState = await program.account.gameAccount.fetch(gameAccount);
      assert.equal(
        gameState.boardState[move.fromSquare],
        0,
        "Source square should be empty"
      );
      assert.equal(
        gameState.boardState[move.toSquare],
        0x13,
        "Destination should have white bishop"
      );
    });

    it("should allow rook moves", async () => {
      // Setup a position where rook can move
      await makeMove(
        program,
        playerWhite,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("a2", "a4")
      );

      await makeMove(
        program,
        playerBlack,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("a7", "a5")
      );

      // Rook move: a1 to a3
      const move = createMoveFromAlgebraic("a1", "a3");

      await makeMove(program, playerWhite, gameAccount, moveHistory, move);

      // Verify the rook moved correctly
      const gameState = await program.account.gameAccount.fetch(gameAccount);
      assert.equal(
        gameState.boardState[move.fromSquare],
        0,
        "Source square should be empty"
      );
      assert.equal(
        gameState.boardState[move.toSquare],
        0x14,
        "Destination should have white rook"
      );
    });

    it("should allow queen moves", async () => {
      // Setup a position where queen can move
      await makeMove(
        program,
        playerWhite,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("d2", "d4")
      );

      await makeMove(
        program,
        playerBlack,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("e7", "e5")
      );

      // Queen move: d1 to d3
      const move = createMoveFromAlgebraic("d1", "d3");

      await makeMove(program, playerWhite, gameAccount, moveHistory, move);

      // Verify the queen moved correctly
      const gameState = await program.account.gameAccount.fetch(gameAccount);
      assert.equal(
        gameState.boardState[move.fromSquare],
        0,
        "Source square should be empty"
      );
      assert.equal(
        gameState.boardState[move.toSquare],
        0x15,
        "Destination should have white queen"
      );
    });

    it("should allow king moves", async () => {
      // Setup a position where king can move
      await makeMove(
        program,
        playerWhite,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("e2", "e4")
      );

      await makeMove(
        program,
        playerBlack,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("e7", "e5")
      );

      // King move: e1 to e2
      const move = createMoveFromAlgebraic("e1", "e2");

      await makeMove(program, playerWhite, gameAccount, moveHistory, move);

      // Verify the king moved correctly
      const gameState = await program.account.gameAccount.fetch(gameAccount);
      assert.equal(
        gameState.boardState[move.fromSquare],
        0,
        "Source square should be empty"
      );
      assert.equal(
        gameState.boardState[move.toSquare],
        0x16,
        "Destination should have white king"
      );
    });
  });

  describe("Special Moves", () => {
    it("should allow kingside castling", async () => {
      // Create a game with a custom position where white can castle kingside
      const customGameData = await createGameForTest(env);
      const customGameAccount = customGameData.gameAccount;
      const customMoveHistory = customGameData.moveHistory;

      // Modify the board state to allow castling
      // Clear pieces between king and rook
      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("e2", "e4")
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("e7", "e5")
      );

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("g1", "f3")
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("b8", "c6")
      );

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("f1", "e2")
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("d7", "d6")
      );

      // Now castle kingside
      const castlingMove = createMoveFromAlgebraic("e1", "g1");

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        castlingMove
      );

      // Verify castling
      const gameState = await program.account.gameAccount.fetch(
        customGameAccount
      );

      assert.equal(
        gameState.boardState[castlingMove.fromSquare],
        0,
        "King's original square should be empty"
      );
      assert.equal(
        gameState.boardState[castlingMove.toSquare],
        0x16,
        "King should be on g1"
      );
      assert.equal(
        gameState.boardState[7], // h1
        0,
        "Rook's original square should be empty"
      );
      assert.equal(
        gameState.boardState[5], // f1
        0x14,
        "Rook should be on f1"
      );
    });

    it("should allow queenside castling", async () => {
      // Create a game with a custom position where black can castle queenside
      const customGameData = await createGameForTest(env);
      const customGameAccount = customGameData.gameAccount;
      const customMoveHistory = customGameData.moveHistory;

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("d2", "d4") // Pawn d2 → d4
      );

      displayBoard(
        (await program.account.gameAccount.fetch(customGameAccount)).boardState,
        "Board after d2 → d4"
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("e7", "e5") // Pawn e7 → e5 (or anything)
      );

      displayBoard(
        (await program.account.gameAccount.fetch(customGameAccount)).boardState,
        "Board after e7 → e5"
      );

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("b1", "c3") // Knight b1 → c3
      );

      displayBoard(
        (await program.account.gameAccount.fetch(customGameAccount)).boardState,
        "Board after b1 → c3"
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("d7", "d5") // Pawn d7 → d5 (or anything
      );

      displayBoard(
        (await program.account.gameAccount.fetch(customGameAccount)).boardState,
        "Board after d7 → d5"
      );

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("c1", "f4") // Bishop c1 → f4 (or e3)
      );

      displayBoard(
        (await program.account.gameAccount.fetch(customGameAccount)).boardState,
        "Board after c1 → f4"
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("g8", "f6") // Knight g8 → f6 (or anything)
      );

      displayBoard(
        (await program.account.gameAccount.fetch(customGameAccount)).boardState,
        "Board after g8 → f6"
      );

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("d1", "d2") // Queen d1 → d2 (or c1)
      );

      displayBoard(
        (await program.account.gameAccount.fetch(customGameAccount)).boardState,
        "Board after d1 → d2"
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("c7", "c5") // Pawn c7 → c5 (or anything
      );

      displayBoard(
        (await program.account.gameAccount.fetch(customGameAccount)).boardState,
        "Board after c7 → c5"
      );

      // Now castle queenside for black
      const castlingMove = createMoveFromAlgebraic("e1", "c1");

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        castlingMove
      );

      // Verify castling
      const gameState = await program.account.gameAccount.fetch(
        customGameAccount
      );

      console.dir(gameState.boardState, { depth: null });

      displayBoard(gameState.boardState, "Board after queenside castling");

      assert.equal(
        gameState.boardState[castlingMove.fromSquare],
        0,
        "King's original square should be empty"
      );
      assert.equal(
        gameState.boardState[castlingMove.toSquare],
        0x16,
        "King should be on c1"
      );
      assert.equal(
        gameState.boardState[0], // a1
        0,
        "Rook's original square should be empty"
      );
      assert.equal(
        gameState.boardState[3], // d1
        0x14,
        "Rook should be on d1"
      );
    });

    it("should allow pawn promotion", async () => {
      // Create a custom game with a pawn ready for promotion
      const customGameData = await createGameForTest(env);
      const customGameAccount = customGameData.gameAccount;
      const customMoveHistory = customGameData.moveHistory;

      console.log("Setting up pawn promotion test...");

      // Following the exact path: White: c4 c5 c6 cxb7 bxa8=Q, Black: Nf6 Ng8 Nf6 Ng8

      // 1. White: c2 to c4
      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("c2", "c4"),
        true
      );

      // 1. Black: Ng8 to Nf6
      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("g8", "f6"),
        true
      );

      // 2. White: c4 to c5
      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("c4", "c5"),
        true
      );

      // 2. Black: Nf6 to Ng8
      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("f6", "g8"),
        true
      );

      // 3. White: c5 to c6
      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("c5", "c6"),
        true
      );

      // 3. Black: Ng8 to Nf6
      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("g8", "f6"),
        true
      );

      // 4. White: c6 captures b7 (cxb7)
      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("c6", "b7"),
        true
      );

      // 4. Black: Nf6 to Ng8
      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("f6", "g8"),
        true
      );

      // 5. White: b7 captures a8 and promotes to Queen (bxa8=Q)
      const promotionMove = createMoveFromAlgebraic("b7", "a8");
      promotionMove.promotionPiece = {
        [PieceType.Queen]: {},
      } as anchor.IdlTypes<Chess>["pieceType"];

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        promotionMove,
        true
      );

      console.log("Promotion move completed!");

      displayBoard(
        (await program.account.gameAccount.fetch(customGameAccount)).boardState,
        "Board after b7 captures a8 and promotes to Queen"
      );

      // Verify promotion
      const gameState = await program.account.gameAccount.fetch(
        customGameAccount
      );

      // Check that the original square (b7) is now empty
      assert.equal(
        gameState.boardState[promotionMove.fromSquare],
        0x00,
        "Pawn's original square (b7) should be empty after promotion"
      );

      // Check that the promotion square (a8) has a white queen (captured the black rook)
      assert.equal(
        gameState.boardState[promotionMove.toSquare],
        0x15,
        "Promotion square (a8) should have white queen (0x15)"
      );

      console.log("✅ Pawn promotion test passed!");
    });

    it("should allow en passant captures", async () => {
      // Setup a position for en passant

      // 1. White: e2 to e4
      await makeMove(
        program,
        playerWhite,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("e2", "e4"),
        true
      );

      // 1. Black: d7 to d5
      await makeMove(
        program,
        playerBlack,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("a7", "a6"),
        true
      );

      // 2. White: e4 to e5
      await makeMove(
        program,
        playerWhite,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("e4", "e5"),
        true
      );

      // Move black pawn to adjacent square
      // 2. Black: d7 to d5
      await makeMove(
        program,
        playerBlack,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("d7", "d5"),
        true
      );

      // Perform en passant capture
      const enPassantMove = createMoveFromAlgebraic("e5", "d6");

      await makeMove(
        program,
        playerWhite,
        gameAccount,
        moveHistory,
        enPassantMove,
        true
      );

      // Verify en passant
      const gameState = await program.account.gameAccount.fetch(gameAccount);

      // Original pawn position should be empty
      assert.equal(
        gameState.boardState[enPassantMove.fromSquare],
        0,
        "White pawn's original square should be empty"
      );

      // Destination square should have white pawn
      assert.equal(
        gameState.boardState[enPassantMove.toSquare],
        0x11,
        "Destination square should have white pawn"
      );

      // Captured black pawn should be removed
      const capturedPawnSquare = 51; // d5 square
      assert.equal(
        gameState.boardState[capturedPawnSquare],
        0,
        "Captured pawn square should be empty"
      );
    });
  });

  describe("Invalid Moves", () => {
    it("should reject moves when not player's turn", async () => {
      // Try to make a move as black first (should fail)
      const move = createMoveFromAlgebraic("e7", "e5");

      try {
        await makeMove(
          program,
          playerBlack,
          gameAccount,
          moveHistory,
          move,
          true
        );

        assert.fail("Transaction should have failed");
      } catch (err) {
        assert.include(
          err.message,
          "Error",
          "Transaction should fail with appropriate error"
        );
      }
    });

    it("should reject illegal piece movements", async () => {
      // Try to move a pawn diagonally without capturing
      const move = createMoveFromAlgebraic("e2", "d3");

      try {
        await makeMove(
          program,
          playerWhite,
          gameAccount,
          moveHistory,
          move,
          true
        );

        assert.fail("Transaction should have failed");
      } catch (err) {
        // Expected error
        assert.include(
          err.message,
          "Error",
          "Transaction should fail with appropriate error"
        );
      }
    });

    it("should reject moves that would leave the king in check", async () => {
      // Setup a position where moving a piece would expose the king to check
      await makeMove(
        program,
        playerWhite,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("e2", "e4"),
        true
      );

      await makeMove(
        program,
        playerBlack,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("e7", "e5"),
        true
      );

      await makeMove(
        program,
        playerWhite,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("f1", "c4"),
        true
      );

      await makeMove(
        program,
        playerBlack,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("d8", "h4"),
        true
      );

      // Try to move the f2 pawn, which would expose the king to check from the black queen
      const illegalMove = createMoveFromAlgebraic("f2", "f3");

      try {
        await makeMove(
          program,
          playerWhite,
          gameAccount,
          moveHistory,
          illegalMove,
          true
        );

        assert.fail("Transaction should have failed");
      } catch (err) {
        assert.include(
          err.message,
          "Error",
          "Transaction should fail with appropriate error"
        );
      }
    });

    it("should require promotion piece when pawn reaches last rank", async () => {
      // Create a custom game with a pawn ready for promotion
      const customGameData = await createGameForTest(env);
      const customGameAccount = customGameData.gameAccount;
      const customMoveHistory = customGameData.moveHistory;

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("a2", "a4"),
        true
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("h7", "h6"),
        true
      );

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("a4", "a5"),
        true
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("h6", "h5"),
        true
      );

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("a5", "a6"),
        true
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("h5", "h4"),
        true
      );

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("a6", "b7"),
        true
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("h4", "h3"),
        true
      );

      // Try to promote without specifying promotion piece
      const promotionMove = createMoveFromAlgebraic("b7", "a8");

      try {
        await makeMove(
          program,
          playerWhite,
          customGameAccount,
          customMoveHistory,
          promotionMove,
          true
        );

        assert.fail("Transaction should have failed");
      } catch (err) {
        assert.include(err.message, "Error", "Should require promotion piece");
      }
    });

    it("should reject invalid promotion pieces", async () => {
      // Create a custom game with a pawn ready for promotion
      const customGameData = await createGameForTest(env);
      const customGameAccount = customGameData.gameAccount;
      const customMoveHistory = customGameData.moveHistory;

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("a2", "a4"),
        true
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("h7", "h6"),
        true
      );

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("a4", "a5"),
        true
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("h6", "h5"),
        true
      );

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("a5", "a6"),
        true
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("h5", "h4"),
        true
      );

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("a6", "b7"),
        true
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("h4", "h3"),
        true
      );

      // Try to promote to a pawn or king (invalid)
      const promotionMove = createMoveFromAlgebraic("b7", "a8");
      promotionMove.promotionPiece = {
        [PieceType.King]: {},
      } as anchor.IdlTypes<Chess>["pieceType"];

      try {
        await makeMove(
          program,
          playerWhite,
          customGameAccount,
          customMoveHistory,
          promotionMove,
          true
        );

        assert.fail("Transaction should have failed");
      } catch (err) {
        assert.include(
          err.message,
          "Error",
          "Should reject invalid promotion piece"
        );
      }
    });
  });

  describe("Game End Conditions", () => {
    it("should detect checkmate", async () => {
      // Setup the quickest possible checkmate (Fool's mate)
      await makeMove(
        program,
        playerWhite,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("f2", "f3"),
        true
      );

      await makeMove(
        program,
        playerBlack,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("e7", "e5"),
        true
      );

      await makeMove(
        program,
        playerWhite,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("g2", "g4"),
        true
      );

      // Checkmate move
      const checkmateMove = createMoveFromAlgebraic("d8", "h4");

      await makeMove(
        program,
        playerBlack,
        gameAccount,
        moveHistory,
        checkmateMove,
        true
      );

      // Verify game state
      const gameState = await program.account.gameAccount.fetch(gameAccount);
      assert.equal(
        gameState.gameStatus.finished ? true : false,
        true,
        "Game should be finished"
      );
      assert.equal(
        gameState.gameResult.checkmate ? true : false,
        true,
        "Game result should be checkmate"
      );
      assert.deepEqual(
        gameState.winner.toBase58(),
        playerBlack.publicKey.toBase58(),
        "Black should be the winner"
      );
    });

    it("should detect stalemate", async () => {
      // Setup a stalemate position
      const customGameData = await createGameForTest(env);
      const customGameAccount = customGameData.gameAccount;
      const customMoveHistory = customGameData.moveHistory;

      // Setup a sequence that leads to stalemate
      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("c2", "c4"),
        true
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("h7", "h5"),
        true
      );

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("h2", "h4"),
        true
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("a7", "a5"),
        true
      );

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("d1", "a4"),
        true
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("a8", "a6"),
        true
      );

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("a4", "a5"),
        true
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("a6", "h6"),
        true
      );

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("a5", "c7"),
        true
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("f7", "f6"),
        true
      );

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("c7", "d7"),
        true
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("e8", "f7"),
        true
      );

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("d7", "b7"),
        true
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("d8", "d3"),
        true
      );

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("b7", "b8"),
        true
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("d3", "h7"),
        true
      );

      await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("b8", "c8"),
        true
      );

      await makeMove(
        program,
        playerBlack,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("f7", "g6"),
        true
      );

      const tx = await makeMove(
        program,
        playerWhite,
        customGameAccount,
        customMoveHistory,
        createMoveFromAlgebraic("c8", "e6"),
        true
      );

      // Verify game state
      const gameState = await program.account.gameAccount.fetch(
        customGameAccount
      );
      assert.equal(
        gameState.gameStatus.finished ? true : false,
        true,
        "Game should be finished"
      );
      assert.equal(
        gameState.gameResult.stalemate ? true : false,
        true,
        "Game result should be stalemate"
      );
      assert.equal(gameState.winner, null, "No winner in stalemate");
    });
  });

  describe("Move Recording", () => {
    it("should record moves in the move history", async () => {
      const move = createMoveFromAlgebraic("e2", "e4");

      await makeMove(
        program,
        playerWhite,
        gameAccount,
        moveHistory,
        move,
        false
      );

      // Fetch the move history
      const history = await program.account.moveHistory.fetch(moveHistory);

      // Verify move was recorded
      assert.equal(history.moveCount, 1, "Move count should be 1");

      const recordedMove = history.moves[0];
      assert.equal(
        recordedMove.fromSquare,
        move.fromSquare,
        "From square should match"
      );
      assert.equal(
        recordedMove.toSquare,
        move.toSquare,
        "To square should match"
      );
      assert.equal(
        recordedMove.pieceMoved,
        getPieceTypeValue(PieceType.Pawn),
        "Piece moved should be white pawn"
      );
    });

    it("should record captures correctly", async () => {
      // Make moves to set up a capture
      await makeMove(
        program,
        playerWhite,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("e2", "e4"),
        false
      );

      await makeMove(
        program,
        playerBlack,
        gameAccount,
        moveHistory,
        createMoveFromAlgebraic("d7", "d5"),
        false
      );

      const captureMove = createMoveFromAlgebraic("e4", "d5");

      // await program.methods
      //   .makeMove(captureMove.fromSquare, captureMove.toSquare, null)
      //   .accountsPartial({
      //     player: playerWhite.publicKey,
      //     gameAccount,
      //     moveHistory,
      //   })
      //   .signers([playerWhite])
      //   .rpc();

      await makeMove(
        program,
        playerWhite,
        gameAccount,
        moveHistory,
        captureMove,
        false
      );

      // Fetch the move history
      const history = await program.account.moveHistory.fetch(moveHistory);

      // Verify capture was recorded
      const recordedCapture = history.moves[2]; // Third move
      assert.equal(
        recordedCapture.fromSquare,
        captureMove.fromSquare,
        "From square should match"
      );
      assert.equal(
        recordedCapture.toSquare,
        captureMove.toSquare,
        "To square should match"
      );
      assert.equal(
        recordedCapture.capturedPiece,
        getPieceTypeValue(PieceType.Pawn),
        "Captured piece should be pawn"
      );
    });
  });

  describe("Time Controls", () => {
    it("should track time usage", async () => {
      // Create a game with time control
      const timeControlGameData = await createGameForTest(env, {
        timeControl: {
          initialTime: 600, // 10 minutes
          increment: 5, // 5 second increment
          moveTimeLimit: 60, // 60 seconds per move
        },
      });

      const timeControlGameAccount = timeControlGameData.gameAccount;
      const timeControlMoveHistory = timeControlGameData.moveHistory;

      const move = createMoveFromAlgebraic("e2", "e4");

      await makeMove(
        program,
        playerWhite,
        timeControlGameAccount,
        timeControlMoveHistory,
        move,
        false
      );

      // Fetch game state
      const gameState = await program.account.gameAccount.fetch(
        timeControlGameAccount
      );

      // Verify time tracking
      assert.isNotNull(
        gameState.lastMoveAt,
        "Last move timestamp should be recorded"
      );
      assert.isAtMost(
        gameState.timeUsedWhite,
        600,
        "White time usage should be tracked"
      );
    });
  });
});
