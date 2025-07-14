// import * as anchor from "@coral-xyz/anchor";
// import { Program } from "@coral-xyz/anchor";
// import {
//   PublicKey,
//   Keypair,
//   Transaction,
//   SystemProgram,
//   Connection,
// } from "@solana/web3.js";
// import {
//   MINT_SIZE,
//   TOKEN_PROGRAM_ID,
//   createAssociatedTokenAccountIdempotentInstruction,
//   createInitializeMint2Instruction,
//   getAssociatedTokenAddressSync,
//   getMinimumBalanceForRentExemptMint,
// } from "@solana/spl-token";
// import { Chess } from "../target/types/chess";
// import { ChessTestUtils, TestGameData } from "./utils";
// import { assert } from "chai";

// describe("chess", () => {
//   console.log("Running chess program tests...");
//   const provider = anchor.AnchorProvider.env();
//   anchor.setProvider(provider);
//   const program = anchor.workspace.chess as Program<Chess>;

//   //   const erProgram = new Program<Chess>(program.idl, {
//   //     connection: new Connection("http://localhost:8899"),
//   //   });

//   const utils = new ChessTestUtils(program, provider);
//   //   const erUtils = new ChessTestUtils(erProgram, erProgram.provider as any);

//   // Test keypairs
//   let authority: Keypair;
//   let playerWhite: Keypair;
//   let playerBlack: Keypair;

//   let integrator1: Keypair;
//   let integrator1Id: PublicKey;
//   let integrator2: Keypair;
//   let integrator2Id: PublicKey;

//   let feeVault: Keypair;
//   let newFeeVault: Keypair;

//   let feeVault1: Keypair;
//   let feeVault2: Keypair;

//   // Test accounts
//   let gameAccountPDA: PublicKey;
//   let freeGameAccountPDA: PublicKey;
//   let gameAuthorityPDA: PublicKey;
//   let tokenVaultPDA: PublicKey;
//   let moveHistoryPDA: PublicKey;
//   let testGameData: TestGameData;

//   let platformConfigPDA: PublicKey;
//   let platformConfigBump: number;

//   let integrator1ConfigPDA: PublicKey;
//   let integrator1ConfigBump: number;
//   let integrator2ConfigPDA: PublicKey;
//   let integrator2ConfigBump: number;

//   let mint = Keypair.generate();

//   // Test data
//   const testFeeBasisPoints = 500; // 5%
//   const newFeeBasisPoints = 750; // 7.5%

//   const testFeeBasisPoints1 = 300; // 3%
//   const testFeeBasisPoints2 = 500; // 5%

//   before(async () => {
//     // Generate test keypairs
//     authority = ChessTestUtils.generateKeypair();
//     playerWhite = ChessTestUtils.generateKeypair();
//     playerBlack = ChessTestUtils.generateKeypair();

//     integrator1 = ChessTestUtils.generateKeypair();
//     integrator1Id = ChessTestUtils.generateKeypair().publicKey;
//     integrator2 = ChessTestUtils.generateKeypair();
//     integrator2Id = ChessTestUtils.generateKeypair().publicKey;
//     feeVault1 = ChessTestUtils.generateKeypair();
//     feeVault2 = ChessTestUtils.generateKeypair();
//     newFeeVault = ChessTestUtils.generateKeypair();

//     feeVault = ChessTestUtils.generateKeypair();
//     newFeeVault = ChessTestUtils.generateKeypair();

//     // Airdrop SOL to test accounts
//     await utils.airdropSol(authority, 10);
//     await utils.airdropSol(playerWhite, 10);
//     await utils.airdropSol(playerBlack, 10);

//     await utils.airdropSol(integrator1, 10);
//     await utils.airdropSol(integrator2, 10);

//     // Get PDAs
//     [platformConfigPDA, platformConfigBump] = utils.getPlatformConfigPDA();

//     // Get integrator config PDAs
//     [integrator1ConfigPDA, integrator1ConfigBump] =
//       utils.getIntegratorConfigPDA(integrator1Id);

//     [integrator2ConfigPDA, integrator2ConfigBump] =
//       utils.getIntegratorConfigPDA(integrator2Id);

//     [gameAuthorityPDA] = utils.getGameAuthorityPDA();

//     // Create test game data
//     testGameData = ChessTestUtils.createTestGameData();

//     // mint
//     const tx = new Transaction().add(
//       SystemProgram.createAccount({
//         fromPubkey: provider.publicKey,
//         newAccountPubkey: mint.publicKey,
//         lamports: await getMinimumBalanceForRentExemptMint(provider.connection),
//         space: MINT_SIZE,
//         programId: TOKEN_PROGRAM_ID,
//       }),
//       createInitializeMint2Instruction(
//         mint.publicKey,
//         6,
//         provider.publicKey,
//         null,
//         TOKEN_PROGRAM_ID
//       )
//     );

//     await provider.sendAndConfirm(tx, [mint]);

//     await utils.setupPlayerWithTokens(
//       mint.publicKey,
//       playerWhite,
//       1_000_000_000
//     );
//     await utils.setupPlayerWithTokens(
//       mint.publicKey,
//       playerBlack,
//       1_000_000_000
//     );
//   });

//   // platform
//   //   describe("Create Platform Config", () => {
//   //     it("Should create platform config successfully with valid admin", async () => {
//   //       try {
//   //         const tx = await program.methods
//   //           .createPlatformConfig(testFeeBasisPoints, feeVault.publicKey)
//   //           .accountsPartial({
//   //             admin: authority.publicKey,
//   //             config: platformConfigPDA,
//   //             systemProgram: anchor.web3.SystemProgram.programId,
//   //           })
//   //           .signers([authority])
//   //           .rpc();

//   //         console.log("Create platform config tx:", tx);

//   //         const platformConfig = await utils.fetchPlatformConfigAccount(
//   //           platformConfigPDA
//   //         );

//   //         assert.equal(
//   //           platformConfig.feeBasisPoints,
//   //           testFeeBasisPoints,
//   //           "Fee basis points should match"
//   //         );
//   //         ChessTestUtils.assertPublicKeysEqual(
//   //           platformConfig.authority,
//   //           authority.publicKey,
//   //           "Authority should be set to admin"
//   //         );
//   //         ChessTestUtils.assertPublicKeysEqual(
//   //           platformConfig.feeVault,
//   //           feeVault.publicKey,
//   //           "Fee vault should match"
//   //         );
//   //         assert.equal(
//   //           platformConfig.bump,
//   //           platformConfigBump,
//   //           "Bump should be set correctly"
//   //         );

//   //         console.log("✅ Platform config created successfully");
//   //         console.log(`   Fee Basis Points: ${platformConfig.feeBasisPoints}`);
//   //         console.log(`   Authority: ${platformConfig.authority.toString()}`);
//   //         console.log(`   Fee Vault: ${platformConfig.feeVault.toString()}`);
//   //         console.log(`   Bump: ${platformConfig.bump}`);
//   //       } catch (error) {
//   //         console.error("❌ Create platform config failed:", error);
//   //         throw error;
//   //       }
//   //     });
//   //   });

//   //   // intergrator
//   //   describe("Initialize Integrator", () => {
//   //     it("Should initialize integrator config for first integrator", async () => {
//   //       try {
//   //         const tx = await program.methods
//   //           .initializeIntegrator(
//   //             integrator1Id,
//   //             testFeeBasisPoints1,
//   //             feeVault1.publicKey
//   //           )
//   //           .accountsPartial({
//   //             integrator: integrator1.publicKey,
//   //             integratorConfig: integrator1ConfigPDA,
//   //             systemProgram: anchor.web3.SystemProgram.programId,
//   //           })
//   //           .signers([integrator1])
//   //           .rpc();

//   //         console.log("Initialize integrator 1 tx:", tx);

//   //         // Fetch and verify the created config
//   //         const integratorConfig = await utils.fetchIntegratorConfigAccount(
//   //           integrator1ConfigPDA
//   //         );

//   //         ChessTestUtils.assertPublicKeysEqual(
//   //           integratorConfig.integrator,
//   //           integrator1.publicKey,
//   //           "Integrator should be set correctly"
//   //         );
//   //         assert.equal(
//   //           integratorConfig.feeBasisPoints,
//   //           testFeeBasisPoints1,
//   //           "Fee basis points should match"
//   //         );
//   //         ChessTestUtils.assertPublicKeysEqual(
//   //           integratorConfig.feeVault,
//   //           feeVault1.publicKey,
//   //           "Fee vault should match"
//   //         );
//   //         assert.equal(
//   //           integratorConfig.totalGamesCreated.toNumber(),
//   //           0,
//   //           "Total games created should be 0"
//   //         );
//   //         assert.equal(
//   //           integratorConfig.activeGamesCount,
//   //           0,
//   //           "Active games count should be 0"
//   //         );
//   //         assert.equal(
//   //           integratorConfig.totalVolume.toNumber(),
//   //           0,
//   //           "Total volume should be 0"
//   //         );
//   //         assert.equal(
//   //           integratorConfig.platformFeesCollected.toNumber(),
//   //           0,
//   //           "Platform fees collected should be 0"
//   //         );
//   //         assert.equal(
//   //           integratorConfig.nextGameId.toNumber(),
//   //           1,
//   //           "Next game ID should start at 1"
//   //         );
//   //         assert.equal(
//   //           integratorConfig.bump,
//   //           integrator1ConfigBump,
//   //           "Bump should be set correctly"
//   //         );

//   //         console.log("✅ Integrator 1 config initialized successfully");
//   //         console.log(`   Integrator: ${integratorConfig.integrator.toString()}`);
//   //         console.log(`   Fee Basis Points: ${integratorConfig.feeBasisPoints}`);
//   //         console.log(`   Fee Vault: ${integratorConfig.feeVault.toString()}`);
//   //         console.log(
//   //           `   Next Game ID: ${integratorConfig.nextGameId.toNumber()}`
//   //         );
//   //         console.log(`   Bump: ${integratorConfig.bump}`);
//   //       } catch (error) {
//   //         console.error("❌ Initialize integrator 1 failed:", error);
//   //         throw error;
//   //       }
//   //     });
//   //   });

//   //   // create game
//   //   describe("Successful Game Creation", () => {
//   //     it("Should create a new chess game successfully with entry fee", async () => {
//   //       try {
//   //         const integratorConfigBefore = await utils.fetchIntegratorConfigAccount(
//   //           integrator1ConfigPDA
//   //         );

//   //         const gameId = integratorConfigBefore.nextGameId;

//   //         [gameAccountPDA] = utils.getGameAccountPDA(
//   //           integratorConfigBefore.integrator,
//   //           gameId.toNumber()
//   //         );

//   //         [tokenVaultPDA] = utils.getGameTokenVault(
//   //           mint.publicKey,
//   //           gameAccountPDA
//   //         );

//   //         [moveHistoryPDA] = utils.getMoveHistoryPDA(gameAccountPDA);

//   //         const creatorTokenAccount = getAssociatedTokenAddressSync(
//   //           mint.publicKey,
//   //           playerWhite.publicKey,
//   //           false,
//   //           TOKEN_PROGRAM_ID
//   //         );

//   //         const initialTokenBalance =
//   //           await provider.connection.getTokenAccountBalance(creatorTokenAccount);

//   //         const tx = await program.methods
//   //           .createGame(
//   //             new anchor.BN(testGameData.entryFee),
//   //             testGameData.timeControl,
//   //             testGameData.ratedGame,
//   //             testGameData.allowDrawOffers
//   //           )
//   //           .accountsPartial({
//   //             creator: playerWhite.publicKey,
//   //             integratorConfig: integrator1ConfigPDA,
//   //             gameAuthority: gameAuthorityPDA,
//   //             gameAccount: gameAccountPDA,
//   //             tokenMint: mint.publicKey,
//   //             creatorTokenAccount: creatorTokenAccount,
//   //             tokenVault: tokenVaultPDA,
//   //             moveHistory: moveHistoryPDA,
//   //             tokenProgram: TOKEN_PROGRAM_ID,
//   //             associatedTokenProgram: anchor.utils.token.ASSOCIATED_PROGRAM_ID,
//   //             systemProgram: anchor.web3.SystemProgram.programId,
//   //           })
//   //           .signers([playerWhite])
//   //           .rpc();

//   //         console.log("Create game transaction signature:", tx);

//   //         const gameAccount = await utils.fetchGameAccount(gameAccountPDA);

//   //         assert.equal(
//   //           gameAccount.gameId.toNumber(),
//   //           gameId.toNumber(),
//   //           "Game ID should match"
//   //         );
//   //         ChessTestUtils.assertPublicKeysEqual(
//   //           gameAccount.playerWhite,
//   //           playerWhite.publicKey,
//   //           "Player white should match"
//   //         );
//   //         assert.isNull(
//   //           gameAccount.playerBlack,
//   //           "Player black should be null initially"
//   //         );
//   //         assert.isTrue(
//   //           gameAccount.playerWhiteDeposited,
//   //           "Player white should be marked as deposited"
//   //         );
//   //         assert.isFalse(
//   //           gameAccount.playerBlackDeposited,
//   //           "Player black should not be deposited yet"
//   //         );
//   //         assert.equal(
//   //           gameAccount.entryFee.toNumber(),
//   //           testGameData.entryFee,
//   //           "Entry fee should match"
//   //         );
//   //         assert.equal(
//   //           gameAccount.totalPrizePool.toNumber(),
//   //           testGameData.entryFee,
//   //           "Prize pool should equal entry fee"
//   //         );
//   //         assert.isTrue(gameAccount.ratedGame, "Should be marked as rated game");
//   //         assert.isTrue(gameAccount.allowDrawOffers, "Should allow draw offers");

//   //         assert.deepEqual(
//   //           gameAccount.gameStatus,
//   //           { waitingForPlayer: {} },
//   //           "Game status should be waiting for player"
//   //         );
//   //         assert.deepEqual(
//   //           gameAccount.currentTurn,
//   //           { white: {} },
//   //           "Current turn should be white"
//   //         );
//   //         assert.deepEqual(
//   //           gameAccount.gameResult,
//   //           { none: {} },
//   //           "Game result should be none"
//   //         );

//   //         const boardState = gameAccount.boardState;
//   //         assert.isTrue(
//   //           ChessTestUtils.validateInitialBoard(boardState),
//   //           "Board should be in initial position"
//   //         );

//   //         ChessTestUtils.assertPublicKeysEqual(
//   //           gameAccount.tokenMint,
//   //           mint.publicKey,
//   //           "Token mint should match"
//   //         );
//   //         ChessTestUtils.assertPublicKeysEqual(
//   //           gameAccount.tokenVault,
//   //           tokenVaultPDA,
//   //           "Token vault should match"
//   //         );

//   //         assert.equal(
//   //           gameAccount.whiteDeposit.toNumber(),
//   //           testGameData.entryFee,
//   //           "White deposit should match entry fee"
//   //         );
//   //         assert.equal(
//   //           gameAccount.blackDeposit.toNumber(),
//   //           0,
//   //           "Black deposit should be 0"
//   //         );
//   //         assert.equal(
//   //           gameAccount.totalDeposited.toNumber(),
//   //           testGameData.entryFee,
//   //           "Total deposited should match entry fee"
//   //         );

//   //         const integratorConfigAfter = await utils.fetchIntegratorConfigAccount(
//   //           integrator1ConfigPDA
//   //         );

//   //         assert.equal(
//   //           integratorConfigAfter.totalGamesCreated.toNumber(),
//   //           integratorConfigBefore.totalGamesCreated.toNumber() + 1,
//   //           "Total games created should increment"
//   //         );
//   //         assert.equal(
//   //           integratorConfigAfter.activeGamesCount,
//   //           integratorConfigBefore.activeGamesCount + 1,
//   //           "Active games count should increment"
//   //         );
//   //         assert.equal(
//   //           integratorConfigAfter.totalVolume.toNumber(),
//   //           integratorConfigBefore.totalVolume.toNumber() + testGameData.entryFee,
//   //           "Total volume should include entry fee"
//   //         );
//   //         assert.equal(
//   //           integratorConfigAfter.nextGameId.toNumber(),
//   //           gameId.toNumber() + 1,
//   //           "Next game ID should increment"
//   //         );

//   //         const finalTokenBalance =
//   //           await provider.connection.getTokenAccountBalance(creatorTokenAccount);

//   //         const tokenDiff =
//   //           parseInt(initialTokenBalance.value.amount) -
//   //           parseInt(finalTokenBalance.value.amount);
//   //         assert.equal(
//   //           tokenDiff,
//   //           testGameData.entryFee,
//   //           "Token balance should decrease by entry fee"
//   //         );

//   //         const vaultBalance = await provider.connection.getTokenAccountBalance(
//   //           tokenVaultPDA
//   //         );
//   //         assert.equal(
//   //           parseInt(vaultBalance.value.amount),
//   //           testGameData.entryFee,
//   //           "Token vault should contain entry fee"
//   //         );

//   //         const moveHistory = await program.account.moveHistory.fetch(
//   //           moveHistoryPDA
//   //         );
//   //         ChessTestUtils.assertPublicKeysEqual(
//   //           moveHistory.gameAccount,
//   //           gameAccountPDA,
//   //           "Move history should reference correct game"
//   //         );
//   //         assert.equal(
//   //           moveHistory.moveCount,
//   //           0,
//   //           "Should have no moves initially"
//   //         );

//   //         console.log("✅ Game created successfully");
//   //         console.log(`   Game ID: ${gameAccount.gameId.toNumber()}`);
//   //         console.log(`   Entry Fee: ${gameAccount.entryFee.toNumber()} tokens`);
//   //         console.log(
//   //           `   Prize Pool: ${gameAccount.totalPrizePool.toNumber()} tokens`
//   //         );
//   //         console.log(`   Game Account: ${gameAccountPDA.toString()}`);
//   //         console.log(`   Token Vault: ${tokenVaultPDA.toString()}`);
//   //         console.log(`   Move History: ${moveHistoryPDA.toString()}`);
//   //       } catch (error) {
//   //         console.error("❌ Create game failed:", error);
//   //         throw error;
//   //       }
//   //     });
//   //   });

//   //   // join game
//   //   describe("Successful Join Game", () => {
//   //     it("Should allow second player to join game with entry fee", async () => {
//   //       try {
//   //         const playerBlackTokenAccount = getAssociatedTokenAddressSync(
//   //           mint.publicKey,
//   //           playerBlack.publicKey,
//   //           false,
//   //           TOKEN_PROGRAM_ID
//   //         );

//   //         const initialBlackTokenBalance = await utils.getTokenAccountBalance(
//   //           playerBlackTokenAccount
//   //         );
//   //         const initialVaultBalance = await utils.getTokenAccountBalance(
//   //           tokenVaultPDA
//   //         );
//   //         const gameAccountBefore = await utils.fetchGameAccount(gameAccountPDA);

//   //         const integratorConfigBefore = await utils.fetchIntegratorConfigAccount(
//   //           integrator1ConfigPDA
//   //         );

//   //         const tx = await program.methods
//   //           .joinGame()
//   //           .accountsPartial({
//   //             joiner: playerBlack.publicKey,
//   //             integratorConfig: integrator1ConfigPDA,
//   //             gameAuthority: gameAuthorityPDA,
//   //             gameAccount: gameAccountPDA,
//   //             tokenMint: mint.publicKey,
//   //             tokenVault: tokenVaultPDA,
//   //             playerTokenAccount: playerBlackTokenAccount,
//   //             moveHistory: moveHistoryPDA,
//   //             tokenProgram: TOKEN_PROGRAM_ID,
//   //             systemProgram: anchor.web3.SystemProgram.programId,
//   //           })
//   //           .signers([playerBlack])
//   //           .rpc();

//   //         console.log("Join game transaction signature:", tx);

//   //         const gameAccountAfter = await utils.fetchGameAccount(gameAccountPDA);

//   //         ChessTestUtils.assertPublicKeysEqual(
//   //           gameAccountAfter.playerWhite,
//   //           playerWhite.publicKey,
//   //           "Player white should remain the same"
//   //         );
//   //         ChessTestUtils.assertPublicKeysEqual(
//   //           gameAccountAfter.playerBlack,
//   //           playerBlack.publicKey,
//   //           "Player black should be set"
//   //         );
//   //         assert.isTrue(
//   //           gameAccountAfter.playerWhiteDeposited,
//   //           "Player white should still be deposited"
//   //         );
//   //         assert.isTrue(
//   //           gameAccountAfter.playerBlackDeposited,
//   //           "Player black should now be deposited"
//   //         );

//   //         assert.deepEqual(
//   //           gameAccountAfter.gameStatus,
//   //           { inProgress: {} },
//   //           "Game status should be in progress"
//   //         );
//   //         assert.isNotNull(
//   //           gameAccountAfter.startedAt,
//   //           "Started time should be set"
//   //         );
//   //         assert.isNotNull(
//   //           gameAccountAfter.lastMoveAt,
//   //           "Last move time should be set"
//   //         );
//   //         assert.isTrue(
//   //           gameAccountAfter.isLocked,
//   //           "Game should be locked after both players join"
//   //         );

//   //         assert.equal(
//   //           gameAccountAfter.blackDeposit.toNumber(),
//   //           gameAccountBefore.entryFee.toNumber(),
//   //           "Black deposit should match entry fee"
//   //         );
//   //         assert.equal(
//   //           gameAccountAfter.totalDeposited.toNumber(),
//   //           gameAccountBefore.entryFee.toNumber() * 2,
//   //           "Total deposited should be double entry fee"
//   //         );

//   //         assert.equal(
//   //           gameAccountAfter.totalPrizePool.toNumber(),
//   //           gameAccountBefore.entryFee.toNumber() * 2,
//   //           "Prize pool should double"
//   //         );

//   //         const finalBlackTokenBalance = await utils.getTokenAccountBalance(
//   //           playerBlackTokenAccount
//   //         );
//   //         const finalVaultBalance = await utils.getTokenAccountBalance(
//   //           tokenVaultPDA
//   //         );

//   //         assert.equal(
//   //           initialBlackTokenBalance - finalBlackTokenBalance,
//   //           gameAccountBefore.entryFee.toNumber(),
//   //           "Black player token balance should decrease by entry fee"
//   //         );
//   //         assert.equal(
//   //           finalVaultBalance - initialVaultBalance,
//   //           gameAccountBefore.entryFee.toNumber(),
//   //           "Token vault balance should increase by entry fee"
//   //         );

//   //         const integratorConfigAfter = await utils.fetchIntegratorConfigAccount(
//   //           integrator1ConfigPDA
//   //         );
//   //         assert.equal(
//   //           integratorConfigAfter.totalVolume.toNumber(),
//   //           integratorConfigBefore.totalVolume.toNumber() +
//   //             gameAccountBefore.entryFee.toNumber(),
//   //           "Total volume should include black player's entry fee"
//   //         );

//   //         console.log("✅ Player joined paid game successfully");
//   //         console.log(
//   //           `   White Player: ${gameAccountAfter.playerWhite.toString()}`
//   //         );
//   //         console.log(
//   //           `   Black Player: ${gameAccountAfter.playerBlack.toString()}`
//   //         );
//   //         console.log(
//   //           `   Total Prize Pool: ${gameAccountAfter.totalPrizePool.toNumber()} tokens`
//   //         );
//   //         console.log(`   Game Status: In Progress`);
//   //         console.log(`   Game Locked: ${gameAccountAfter.isLocked}`);
//   //       } catch (error) {
//   //         console.error("❌ Join paid game failed:", error);
//   //         throw error;
//   //       }
//   //     });
//   //   });

//   //   // make move
//   //   describe("Make Move", () => {
//   //     describe("Successful Moves", () => {
//   //       it("Should allow white player to make a valid pawn move", async () => {
//   //         try {
//   //           const gameAccountBefore = await erUtils.fetchGameAccount(
//   //             gameAccountPDA
//   //           );
//   //           const moveHistoryBefore = await erUtils.fetchMoveHistory(
//   //             moveHistoryPDA
//   //           );

//   //           // Display initial board state
//   //           console.log("\n🎮 Making first move: White pawn e2 → e4");
//   //           ChessTestUtils.displayBoard(
//   //             gameAccountBefore.boardState,
//   //             "📋 Board Before Move"
//   //           );

//   //           // Convert chess notation to square indices
//   //           const fromSquare = ChessTestUtils.squareToIndex("e2"); // 12
//   //           const toSquare = ChessTestUtils.squareToIndex("e4"); // 28

//   //           // Make the move
//   //           const tx = await program.methods
//   //             .makeMove(fromSquare, toSquare, null) // null for no promotion
//   //             .accountsPartial({
//   //               player: playerWhite.publicKey,
//   //               gameAccount: gameAccountPDA,
//   //               moveHistory: moveHistoryPDA,
//   //             })
//   //             .signers([playerWhite])
//   //             .rpc();

//   //           console.log("Make move transaction signature:", tx);

//   //           // Fetch updated game state
//   //           const gameAccountAfter = await utils.fetchGameAccount(gameAccountPDA);
//   //           const moveHistoryAfter = await utils.fetchMoveHistory(moveHistoryPDA);

//   //           // Display board after move
//   //           ChessTestUtils.displayBoard(
//   //             gameAccountAfter.boardState,
//   //             "📋 Board After Move"
//   //           );

//   //           // Display the changes
//   //           ChessTestUtils.compareBoardStates(
//   //             gameAccountBefore.boardState,
//   //             gameAccountAfter.boardState
//   //           );

//   //           // Verify move was recorded
//   //           assert.equal(
//   //             moveHistoryAfter.moveCount,
//   //             moveHistoryBefore.moveCount + 1,
//   //             "Move count should increment"
//   //           );

//   //           // Verify turn switched to black
//   //           assert.deepEqual(
//   //             gameAccountAfter.currentTurn,
//   //             { black: {} },
//   //             "Turn should switch to black"
//   //           );

//   //           // Verify move count increased
//   //           assert.equal(
//   //             gameAccountAfter.moveCount,
//   //             gameAccountBefore.moveCount + 1,
//   //             "Game move count should increment"
//   //           );

//   //           // Verify last move was recorded
//   //           assert.isNotNull(
//   //             gameAccountAfter.lastMove,
//   //             "Last move should be recorded"
//   //           );
//   //           assert.equal(
//   //             gameAccountAfter.lastMove.fromSquare,
//   //             fromSquare,
//   //             "From square should match"
//   //           );
//   //           assert.equal(
//   //             gameAccountAfter.lastMove.toSquare,
//   //             toSquare,
//   //             "To square should match"
//   //           );

//   //           // Verify board state changes
//   //           assert.equal(
//   //             gameAccountAfter.boardState[fromSquare],
//   //             0,
//   //             "From square should be empty after move"
//   //           );
//   //           assert.equal(
//   //             gameAccountAfter.boardState[toSquare],
//   //             0x11, // White pawn
//   //             "To square should contain white pawn"
//   //           );

//   //           // Verify game is still in progress
//   //           assert.deepEqual(
//   //             gameAccountAfter.gameStatus,
//   //             { inProgress: {} },
//   //             "Game should still be in progress"
//   //           );

//   //           // Verify last move time was updated
//   //           assert.isTrue(
//   //             gameAccountAfter.lastMoveAt > gameAccountBefore.lastMoveAt,
//   //             "Last move time should be updated"
//   //           );

//   //           console.log("✅ White pawn move executed successfully");
//   //           console.log(`   Move: e2 → e4 (${fromSquare} → ${toSquare})`);
//   //           console.log(`   Turn: Now Black's turn`);
//   //           console.log(`   Move Count: ${gameAccountAfter.moveCount}`);
//   //           console.log(`   History Count: ${moveHistoryAfter.moveCount}`);
//   //         } catch (error) {
//   //           console.error("❌ White pawn move failed:", error);
//   //           throw error;
//   //         }
//   //       });

//   //       it("Should allow black player to make a knight move", async () => {
//   //         try {
//   //           const gameAccountBefore = await utils.fetchGameAccount(
//   //             gameAccountPDA
//   //           );
//   //           const moveHistoryBefore = await utils.fetchMoveHistory(
//   //             moveHistoryPDA
//   //           );

//   //           console.log("\n🎮 Making second move: Black knight b8 → c6");
//   //           ChessTestUtils.displayBoard(
//   //             gameAccountBefore.boardState,
//   //             "📋 Board Before Black's Move"
//   //           );

//   //           // Black knight from b8 to c6
//   //           const fromSquare = ChessTestUtils.squareToIndex("b8"); // 57
//   //           const toSquare = ChessTestUtils.squareToIndex("c6"); // 42

//   //           // Verify it's black's turn
//   //           assert.deepEqual(
//   //             gameAccountBefore.currentTurn,
//   //             { black: {} },
//   //             "Should be black's turn"
//   //           );

//   //           const tx = await program.methods
//   //             .makeMove(fromSquare, toSquare, null)
//   //             .accountsPartial({
//   //               player: playerBlack.publicKey,
//   //               gameAccount: gameAccountPDA,
//   //               moveHistory: moveHistoryPDA,
//   //             })
//   //             .signers([playerBlack])
//   //             .rpc();

//   //           console.log("Black knight move transaction signature:", tx);

//   //           const gameAccountAfter = await utils.fetchGameAccount(gameAccountPDA);
//   //           const moveHistoryAfter = await utils.fetchMoveHistory(moveHistoryPDA);

//   //           ChessTestUtils.displayBoard(
//   //             gameAccountAfter.boardState,
//   //             "📋 Board After Black's Move"
//   //           );

//   //           ChessTestUtils.compareBoardStates(
//   //             gameAccountBefore.boardState,
//   //             gameAccountAfter.boardState
//   //           );

//   //           // Verify move was recorded
//   //           assert.equal(
//   //             moveHistoryAfter.moveCount,
//   //             moveHistoryBefore.moveCount + 1,
//   //             "Move count should increment"
//   //           );

//   //           // Verify turn switched back to white
//   //           assert.deepEqual(
//   //             gameAccountAfter.currentTurn,
//   //             { white: {} },
//   //             "Turn should switch back to white"
//   //           );

//   //           // Verify board state changes
//   //           assert.equal(
//   //             gameAccountAfter.boardState[fromSquare],
//   //             0,
//   //             "From square should be empty after knight move"
//   //           );
//   //           assert.equal(
//   //             gameAccountAfter.boardState[toSquare],
//   //             0x22, // Black knight
//   //             "To square should contain black knight"
//   //           );

//   //           // Verify fullmove number incremented (after black's move)
//   //           assert.equal(
//   //             gameAccountAfter.fullmoveNumber,
//   //             gameAccountBefore.fullmoveNumber + 1,
//   //             "Fullmove number should increment after black's move"
//   //           );

//   //           // Verify halfmove clock incremented (no pawn move or capture)
//   //           assert.equal(
//   //             gameAccountAfter.halfmoveClock,
//   //             gameAccountBefore.halfmoveClock + 1,
//   //             "Halfmove clock should increment for non-pawn, non-capture move"
//   //           );

//   //           console.log("✅ Black knight move executed successfully");
//   //           console.log(`   Move: b8 → c6 (${fromSquare} → ${toSquare})`);
//   //           console.log(`   Turn: Now White's turn`);
//   //           console.log(`   Fullmove: ${gameAccountAfter.fullmoveNumber}`);
//   //           console.log(`   Total Moves: ${gameAccountAfter.moveCount}`);
//   //         } catch (error) {
//   //           console.error("❌ Black knight move failed:", error);
//   //           throw error;
//   //         }
//   //       });
//   //     });

//   //     // describe("Invalid Moves", () => {
//   //     //   it("Should reject invalid move attempts", async () => {
//   //     //     try {
//   //     //       console.log(
//   //     //         "\n🎮 Attempting invalid move: White trying to move black piece"
//   //     //       );

//   //     //       // Try to move black's piece (should fail)
//   //     //       const fromSquare = ChessTestUtils.squareToIndex("a7"); // Black pawn
//   //     //       const toSquare = ChessTestUtils.squareToIndex("a6");

//   //     //       // This should fail because white player is trying to move black's piece
//   //     //       try {
//   //     //         await program.methods
//   //     //           .makeMove(fromSquare, toSquare, null)
//   //     //           .accountsPartial({
//   //     //             player: playerWhite.publicKey, // White player
//   //     //             gameAccount: gameAccountPDA,
//   //     //             moveHistory: moveHistoryPDA,
//   //     //           })
//   //     //           .signers([playerWhite])
//   //     //           .rpc();

//   //     //         // If we reach here, the test should fail
//   //     //         assert.fail(
//   //     //           "Should have thrown an error for moving opponent's piece"
//   //     //         );
//   //     //       } catch (moveError) {
//   //     //         // Verify it's the correct error
//   //     //         assert.include(
//   //     //           moveError.toString(),
//   //     //           "NotYourPiece",
//   //     //           "Should throw NotYourPiece error"
//   //     //         );
//   //     //         console.log("✅ Correctly rejected moving opponent's piece");
//   //     //       }

//   //     //       // Try to make move when it's not player's turn
//   //     //       console.log(
//   //     //         "\n🎮 Attempting move out of turn: Black trying to move when it's white's turn"
//   //     //       );

//   //     //       const blackPawnFrom = ChessTestUtils.squareToIndex("e7");
//   //     //       const blackPawnTo = ChessTestUtils.squareToIndex("e5");

//   //     //       try {
//   //     //         await program.methods
//   //     //           .makeMove(blackPawnFrom, blackPawnTo, null)
//   //     //           .accountsPartial({
//   //     //             player: playerBlack.publicKey, // Black player
//   //     //             gameAccount: gameAccountPDA,
//   //     //             moveHistory: moveHistoryPDA,
//   //     //           })
//   //     //           .signers([playerBlack])
//   //     //           .rpc();

//   //     //         assert.fail("Should have thrown an error for moving out of turn");
//   //     //       } catch (turnError) {
//   //     //         assert.include(
//   //     //           turnError.toString(),
//   //     //           "NotPlayerTurn",
//   //     //           "Should throw NotPlayerTurn error"
//   //     //         );
//   //     //         console.log("✅ Correctly rejected out-of-turn move");
//   //     //       }

//   //     //       // Try to make an illegal chess move (knight move that's not L-shaped)
//   //     //       console.log(
//   //     //         "\n🎮 Attempting illegal chess move: Invalid knight move"
//   //     //       );

//   //     //       const knightFrom = ChessTestUtils.squareToIndex("g1"); // White knight
//   //     //       const invalidKnightTo = ChessTestUtils.squareToIndex("g4"); // Not L-shaped

//   //     //       try {
//   //     //         await program.methods
//   //     //           .makeMove(knightFrom, invalidKnightTo, null)
//   //     //           .accountsPartial({
//   //     //             player: playerWhite.publicKey,
//   //     //             gameAccount: gameAccountPDA,
//   //     //             moveHistory: moveHistoryPDA,
//   //     //           })
//   //     //           .signers([playerWhite])
//   //     //           .rpc();

//   //     //         assert.fail("Should have thrown an error for illegal knight move");
//   //     //       } catch (illegalError) {
//   //     //         assert.include(
//   //     //           illegalError.toString(),
//   //     //           "InvalidMove",
//   //     //           "Should throw InvalidMove error"
//   //     //         );
//   //     //         console.log("✅ Correctly rejected illegal knight move");
//   //     //       }

//   //     //       // Verify game state hasn't changed after failed moves
//   //     //       const gameAccountAfter = await utils.fetchGameAccount(gameAccountPDA);
//   //     //       assert.deepEqual(
//   //     //         gameAccountAfter.currentTurn,
//   //     //         { white: {} },
//   //     //         "Turn should still be white's after failed moves"
//   //     //       );

//   //     //       console.log("✅ All invalid move scenarios handled correctly");
//   //     //     } catch (error) {
//   //     //       console.error("❌ Invalid move test failed:", error);
//   //     //       throw error;
//   //     //     }
//   //     //   });
//   //     // });

//   //     // describe("Move with Capture", () => {
//   //     //   it("Should handle piece capture correctly", async () => {
//   //     //     try {
//   //     //       // First, let's make a few moves to set up a capture scenario
//   //     //       console.log("\n🎮 Setting up capture scenario...");

//   //     //       // White moves pawn d2 to d4
//   //     //       let fromSquare = ChessTestUtils.squareToIndex("d2");
//   //     //       let toSquare = ChessTestUtils.squareToIndex("d4");

//   //     //       await program.methods
//   //     //         .makeMove(fromSquare, toSquare, null)
//   //     //         .accountsPartial({
//   //     //           player: playerWhite.publicKey,
//   //     //           gameAccount: gameAccountPDA,
//   //     //           moveHistory: moveHistoryPDA,
//   //     //         })
//   //     //         .signers([playerWhite])
//   //     //         .rpc();

//   //     //       // Black moves pawn e7 to e5
//   //     //       fromSquare = ChessTestUtils.squareToIndex("e7");
//   //     //       toSquare = ChessTestUtils.squareToIndex("e5");

//   //     //       await program.methods
//   //     //         .makeMove(fromSquare, toSquare, null)
//   //     //         .accountsPartial({
//   //     //           player: playerBlack.publicKey,
//   //     //           gameAccount: gameAccountPDA,
//   //     //           moveHistory: moveHistoryPDA,
//   //     //         })
//   //     //         .signers([playerBlack])
//   //     //         .rpc();

//   //     //       // White captures black pawn with d4xe5
//   //     //       console.log(
//   //     //         "\n🎮 Executing capture: White pawn d4 captures black pawn e5"
//   //     //       );

//   //     //       const gameAccountBefore = await utils.fetchGameAccount(
//   //     //         gameAccountPDA
//   //     //       );
//   //     //       ChessTestUtils.displayBoard(
//   //     //         gameAccountBefore.boardState,
//   //     //         "📋 Board Before Capture"
//   //     //       );

//   //     //       fromSquare = ChessTestUtils.squareToIndex("d4");
//   //     //       toSquare = ChessTestUtils.squareToIndex("e5"); // Where black pawn is

//   //     //       // Verify there's a black pawn to capture
//   //     //       const capturedPiece = gameAccountBefore.boardState[toSquare];
//   //     //       assert.equal(
//   //     //         capturedPiece,
//   //     //         0x21,
//   //     //         "Should be a black pawn to capture"
//   //     //       );

//   //     //       const tx = await program.methods
//   //     //         .makeMove(fromSquare, toSquare, null)
//   //     //         .accountsPartial({
//   //     //           player: playerWhite.publicKey,
//   //     //           gameAccount: gameAccountPDA,
//   //     //           moveHistory: moveHistoryPDA,
//   //     //         })
//   //     //         .signers([playerWhite])
//   //     //         .rpc();

//   //     //       console.log("Capture move transaction signature:", tx);

//   //     //       const gameAccountAfter = await utils.fetchGameAccount(gameAccountPDA);

//   //     //       ChessTestUtils.displayBoard(
//   //     //         gameAccountAfter.boardState,
//   //     //         "📋 Board After Capture"
//   //     //       );

//   //     //       ChessTestUtils.compareBoardStates(
//   //     //         gameAccountBefore.boardState,
//   //     //         gameAccountAfter.boardState
//   //     //       );

//   //     //       // Verify the capture
//   //     //       assert.equal(
//   //     //         gameAccountAfter.boardState[fromSquare],
//   //     //         0,
//   //     //         "Original square should be empty"
//   //     //       );
//   //     //       assert.equal(
//   //     //         gameAccountAfter.boardState[toSquare],
//   //     //         0x11, // White pawn
//   //     //         "Captured square should now contain white pawn"
//   //     //       );

//   //     //       // Verify last move recorded the capture
//   //     //       assert.isNotNull(
//   //     //         gameAccountAfter.lastMove,
//   //     //         "Last move should be recorded"
//   //     //       );
//   //     //       assert.isNotNull(
//   //     //         gameAccountAfter.lastMove.capturedPiece,
//   //     //         "Captured piece should be recorded"
//   //     //       );
//   //     //       assert.equal(
//   //     //         gameAccountAfter.lastMove.capturedPiece,
//   //     //         capturedPiece,
//   //     //         "Captured piece should match expected piece"
//   //     //       );

//   //     //       // Verify halfmove clock reset (because of capture)
//   //     //       assert.equal(
//   //     //         gameAccountAfter.halfmoveClock,
//   //     //         0,
//   //     //         "Halfmove clock should reset after capture"
//   //     //       );

//   //     //       console.log("✅ Capture executed successfully");
//   //     //       console.log(
//   //     //         `   Captured: ${ChessTestUtils.getPieceName(capturedPiece)}`
//   //     //       );
//   //     //       console.log(
//   //     //         `   Halfmove clock reset to: ${gameAccountAfter.halfmoveClock}`
//   //     //       );
//   //     //     } catch (error) {
//   //     //       console.error("❌ Capture test failed:", error);
//   //     //       throw error;
//   //     //     }
//   //     //   });
//   //     // });
//   //   });
// });
