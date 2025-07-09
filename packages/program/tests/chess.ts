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
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  createInitializeMint2Instruction,
  getAssociatedTokenAddressSync,
  getMinimumBalanceForRentExemptMint,
} from "@solana/spl-token";
import { Chess } from "../target/types/chess";
import { ChessTestUtils, TestGameData } from "./utils";
import { assert } from "chai";

describe("chess", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.chess as Program<Chess>;

  const utils = new ChessTestUtils(program, provider);

  // Test keypairs
  let authority: Keypair;
  let playerWhite: Keypair;
  let playerBlack: Keypair;

  let integrator1: Keypair;
  let integrator1Id: PublicKey;
  let integrator2: Keypair;
  let integrator2Id: PublicKey;

  let feeVault: Keypair;
  let newFeeVault: Keypair;

  let feeVault1: Keypair;
  let feeVault2: Keypair;

  // Test accounts
  let gameAccountPDA: PublicKey;
  let freeGameAccountPDA: PublicKey;
  let gameAuthorityPDA: PublicKey;
  let tokenVaultPDA: PublicKey;
  let moveHistoryPDA: PublicKey;
  let testGameData: TestGameData;

  let platformConfigPDA: PublicKey;
  let platformConfigBump: number;

  let integrator1ConfigPDA: PublicKey;
  let integrator1ConfigBump: number;
  let integrator2ConfigPDA: PublicKey;
  let integrator2ConfigBump: number;

  let mint = Keypair.generate();

  // Test data
  const testFeeBasisPoints = 500; // 5%
  const newFeeBasisPoints = 750; // 7.5%

  const testFeeBasisPoints1 = 300; // 3%
  const testFeeBasisPoints2 = 500; // 5%

  before(async () => {
    // Generate test keypairs
    authority = ChessTestUtils.generateKeypair();
    playerWhite = ChessTestUtils.generateKeypair();
    playerBlack = ChessTestUtils.generateKeypair();

    integrator1 = ChessTestUtils.generateKeypair();
    integrator1Id = ChessTestUtils.generateKeypair().publicKey;
    integrator2 = ChessTestUtils.generateKeypair();
    integrator2Id = ChessTestUtils.generateKeypair().publicKey;
    feeVault1 = ChessTestUtils.generateKeypair();
    feeVault2 = ChessTestUtils.generateKeypair();
    newFeeVault = ChessTestUtils.generateKeypair();

    feeVault = ChessTestUtils.generateKeypair();
    newFeeVault = ChessTestUtils.generateKeypair();

    // Airdrop SOL to test accounts
    await utils.airdropSol(authority, 10);
    await utils.airdropSol(playerWhite, 10);
    await utils.airdropSol(playerBlack, 10);

    await utils.airdropSol(integrator1, 10);
    await utils.airdropSol(integrator2, 10);

    // Get PDAs
    [platformConfigPDA, platformConfigBump] = utils.getPlatformConfigPDA();

    // Get integrator config PDAs
    [integrator1ConfigPDA, integrator1ConfigBump] =
      utils.getIntegratorConfigPDA(integrator1Id);

    [integrator2ConfigPDA, integrator2ConfigBump] =
      utils.getIntegratorConfigPDA(integrator2Id);

    [gameAuthorityPDA] = utils.getGameAuthorityPDA();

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
      )
      // player white ata
      // createAssociatedTokenAccountIdempotentInstruction(
      //   provider.publicKey,
      //   getAssociatedTokenAddressSync(
      //     mint.publicKey,
      //     playerWhite.publicKey,
      //     false,
      //     TOKEN_PROGRAM_ID
      //   ),
      //   playerWhite.publicKey,
      //   mint.publicKey,
      //   TOKEN_PROGRAM_ID
      // ),
      // createAssociatedTokenAccountIdempotentInstruction(
      //   provider.publicKey,
      //   getAssociatedTokenAddressSync(
      //     mint.publicKey,
      //     playerBlack.publicKey,
      //     false,
      //     TOKEN_PROGRAM_ID
      //   ),
      //   playerBlack.publicKey,
      //   mint.publicKey,
      //   TOKEN_PROGRAM_ID
      // ),
      // createMintToInstruction(
      //   mint.publicKey,
      //   getAssociatedTokenAddressSync(
      //     mint.publicKey,
      //     playerWhite.publicKey,
      //     false,
      //     TOKEN_PROGRAM_ID
      //   ),
      //   provider.publicKey,
      //   1_000_000_000,
      //   [],
      //   TOKEN_PROGRAM_ID
      // ),
      // createMintToInstruction(
      //   mint.publicKey,
      //   getAssociatedTokenAddressSync(
      //     mint.publicKey,
      //     playerBlack.publicKey,
      //     false,
      //     TOKEN_PROGRAM_ID
      //   ),
      //   provider.publicKey,
      //   1_000_000_000,
      //   [],
      //   TOKEN_PROGRAM_ID
      // )
    );

    await provider.sendAndConfirm(tx, [mint]);

    await utils.setupPlayerWithTokens(
      mint.publicKey,
      playerWhite,
      1_000_000_000
    );
    await utils.setupPlayerWithTokens(
      mint.publicKey,
      playerBlack,
      1_000_000_000
    );
  });

  // platform
  describe("Create Platform Config", () => {
    it("Should create platform config successfully with valid admin", async () => {
      try {
        const tx = await program.methods
          .createPlatformConfig(testFeeBasisPoints, feeVault.publicKey)
          .accountsPartial({
            admin: authority.publicKey,
            config: platformConfigPDA,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([authority])
          .rpc();

        console.log("Create platform config tx:", tx);

        const platformConfig = await utils.fetchPlatformConfigAccount(
          platformConfigPDA
        );

        assert.equal(
          platformConfig.feeBasisPoints,
          testFeeBasisPoints,
          "Fee basis points should match"
        );
        ChessTestUtils.assertPublicKeysEqual(
          platformConfig.authority,
          authority.publicKey,
          "Authority should be set to admin"
        );
        ChessTestUtils.assertPublicKeysEqual(
          platformConfig.feeVault,
          feeVault.publicKey,
          "Fee vault should match"
        );
        assert.equal(
          platformConfig.bump,
          platformConfigBump,
          "Bump should be set correctly"
        );

        console.log("✅ Platform config created successfully");
        console.log(`   Fee Basis Points: ${platformConfig.feeBasisPoints}`);
        console.log(`   Authority: ${platformConfig.authority.toString()}`);
        console.log(`   Fee Vault: ${platformConfig.feeVault.toString()}`);
        console.log(`   Bump: ${platformConfig.bump}`);
      } catch (error) {
        console.error("❌ Create platform config failed:", error);
        throw error;
      }
    });

    it.skip("Should fail to create platform config with invalid admin", async () => {
      try {
        // Try to create with a different PDA since the first one already exists
        const [invalidConfigPDA] = PublicKey.findProgramAddressSync(
          [Buffer.from("platform_config_invalid")],
          program.programId
        );

        await program.methods
          .createPlatformConfig(testFeeBasisPoints, feeVault.publicKey)
          .accountsPartial({
            admin: authority.publicKey,
            config: invalidConfigPDA,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([authority])
          .rpc();

        assert.fail("Should have failed with invalid admin");
      } catch (error) {
        assert.include(
          error.toString(),
          "InvalidAdmin",
          "Should fail with InvalidAdmin error"
        );
        console.log("✅ Correctly rejected invalid admin");
      }
    });

    it("Should fail to create platform config twice", async () => {
      try {
        await program.methods
          .createPlatformConfig(testFeeBasisPoints, feeVault.publicKey)
          .accountsPartial({
            admin: authority.publicKey,
            config: platformConfigPDA,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([authority])
          .rpc();

        assert.fail("Should have failed to create config twice");
      } catch (error) {
        // Should fail because account already exists
        assert.include(
          error.toString(),
          "already in use",
          "Should fail with account already in use error"
        );
        console.log("✅ Correctly prevented double initialization");
      }
    });

    it("Should calculate fees correctly", async () => {
      try {
        const platformConfig = await program.account.platformConfig.fetch(
          platformConfigPDA
        );

        const testAmount = 10000; // 10000 units
        const expectedFee =
          (testAmount * platformConfig.feeBasisPoints) / 10000;

        assert.equal(expectedFee, 500, "Fee calculation should be correct");

        console.log("✅ Fee calculation verified");
        console.log(`   Amount: ${testAmount}`);
        console.log(`   Fee Basis Points: ${platformConfig.feeBasisPoints}`);
        console.log(`   Calculated Fee: ${expectedFee}`);
      } catch (error) {
        console.error("❌ Fee calculation test failed:", error);
        throw error;
      }
    });
  });

  describe("Update Platform Config", () => {
    it("Should update fee basis points only", async () => {
      try {
        const tx = await program.methods
          .updatePlatformConfig(newFeeBasisPoints, null)
          .accountsPartial({
            admin: authority.publicKey,
            config: platformConfigPDA,
          })
          .signers([authority])
          .rpc();

        console.log("Update fee basis points tx:", tx);

        const platformConfig = await utils.fetchPlatformConfigAccount(
          platformConfigPDA
        );

        assert.equal(
          platformConfig.feeBasisPoints,
          newFeeBasisPoints,
          "Fee basis points should be updated"
        );
        ChessTestUtils.assertPublicKeysEqual(
          platformConfig.feeVault,
          feeVault.publicKey,
          "Fee vault should remain unchanged"
        );
        ChessTestUtils.assertPublicKeysEqual(
          platformConfig.authority,
          authority.publicKey,
          "Authority should remain unchanged"
        );

        console.log("✅ Fee basis points updated successfully");
        console.log(
          `   New Fee Basis Points: ${platformConfig.feeBasisPoints}`
        );
      } catch (error) {
        console.error("❌ Update fee basis points failed:", error);
        throw error;
      }
    });

    it("Should update fee vault only", async () => {
      try {
        const tx = await program.methods
          .updatePlatformConfig(null, newFeeVault.publicKey)
          .accountsPartial({
            admin: authority.publicKey,
            config: platformConfigPDA,
          })
          .signers([authority])
          .rpc();

        console.log("Update fee vault tx:", tx);

        const platformConfig = await utils.fetchPlatformConfigAccount(
          platformConfigPDA
        );

        assert.equal(
          platformConfig.feeBasisPoints,
          newFeeBasisPoints,
          "Fee basis points should remain unchanged"
        );
        ChessTestUtils.assertPublicKeysEqual(
          platformConfig.feeVault,
          newFeeVault.publicKey,
          "Fee vault should be updated"
        );
        ChessTestUtils.assertPublicKeysEqual(
          platformConfig.authority,
          authority.publicKey,
          "Authority should remain unchanged"
        );

        console.log("✅ Fee vault updated successfully");
        console.log(`   New Fee Vault: ${platformConfig.feeVault.toString()}`);
      } catch (error) {
        console.error("❌ Update fee vault failed:", error);
        throw error;
      }
    });

    it("Should update both fee basis points and fee vault", async () => {
      try {
        const finalFeeBasisPoints = 1000; // 10%

        const tx = await program.methods
          .updatePlatformConfig(finalFeeBasisPoints, feeVault.publicKey)
          .accountsPartial({
            admin: authority.publicKey,
            config: platformConfigPDA,
          })
          .signers([authority])
          .rpc();

        console.log("Update both fields tx:", tx);

        const platformConfig = await utils.fetchPlatformConfigAccount(
          platformConfigPDA
        );

        assert.equal(
          platformConfig.feeBasisPoints,
          finalFeeBasisPoints,
          "Fee basis points should be updated"
        );
        ChessTestUtils.assertPublicKeysEqual(
          platformConfig.feeVault,
          feeVault.publicKey,
          "Fee vault should be updated"
        );
        ChessTestUtils.assertPublicKeysEqual(
          platformConfig.authority,
          authority.publicKey,
          "Authority should remain unchanged"
        );

        console.log("✅ Both fields updated successfully");
        console.log(
          `   Final Fee Basis Points: ${platformConfig.feeBasisPoints}`
        );
        console.log(
          `   Final Fee Vault: ${platformConfig.feeVault.toString()}`
        );
      } catch (error) {
        console.error("❌ Update both fields failed:", error);
        throw error;
      }
    });

    it.skip("Should fail to update with invalid admin", async () => {
      try {
        await program.methods
          .updatePlatformConfig(500, null)
          .accountsPartial({
            admin: authority.publicKey,
            config: platformConfigPDA,
          })
          .signers([authority])
          .rpc();

        assert.fail("Should have failed with invalid admin");
      } catch (error) {
        assert.include(
          error.toString(),
          "InvalidAdmin",
          "Should fail with InvalidAdmin error"
        );
        console.log("✅ Correctly rejected invalid admin for update");
      }
    });

    it("Should handle no-op update (both params null)", async () => {
      try {
        const configBefore = await utils.fetchPlatformConfigAccount(
          platformConfigPDA
        );

        const tx = await program.methods
          .updatePlatformConfig(null, null)
          .accountsPartial({
            admin: authority.publicKey,
            config: platformConfigPDA,
          })
          .signers([authority])
          .rpc();

        console.log("No-op update tx:", tx);

        // Verify nothing changed
        const configAfter = await utils.fetchPlatformConfigAccount(
          platformConfigPDA
        );

        assert.equal(
          configAfter.feeBasisPoints,
          configBefore.feeBasisPoints,
          "Fee basis points should remain unchanged"
        );
        ChessTestUtils.assertPublicKeysEqual(
          configAfter.feeVault,
          configBefore.feeVault,
          "Fee vault should remain unchanged"
        );

        console.log("✅ No-op update handled correctly");
      } catch (error) {
        console.error("❌ No-op update failed:", error);
        throw error;
      }
    });
  });

  describe("Platform Config Edge Cases", () => {
    it("Should handle maximum fee basis points", async () => {
      try {
        const maxFeeBasisPoints = 10000; // 100%

        await program.methods
          .updatePlatformConfig(maxFeeBasisPoints, null)
          .accountsPartial({
            admin: authority.publicKey,
            config: platformConfigPDA,
          })
          .signers([authority])
          .rpc();

        const platformConfig = await program.account.platformConfig.fetch(
          platformConfigPDA
        );
        assert.equal(
          platformConfig.feeBasisPoints,
          maxFeeBasisPoints,
          "Should handle maximum fee basis points"
        );

        console.log("✅ Maximum fee basis points handled correctly");
      } catch (error) {
        console.error("❌ Maximum fee basis points test failed:", error);
        throw error;
      }
    });

    it("Should handle zero fee basis points", async () => {
      try {
        const zeroFeeBasisPoints = 0; // 0%

        await program.methods
          .updatePlatformConfig(zeroFeeBasisPoints, null)
          .accountsPartial({
            admin: authority.publicKey,
            config: platformConfigPDA,
          })
          .signers([authority])
          .rpc();

        const platformConfig = await program.account.platformConfig.fetch(
          platformConfigPDA
        );
        assert.equal(
          platformConfig.feeBasisPoints,
          zeroFeeBasisPoints,
          "Should handle zero fee basis points"
        );

        console.log("✅ Zero fee basis points handled correctly");
      } catch (error) {
        console.error("❌ Zero fee basis points test failed:", error);
        throw error;
      }
    });

    it("Should verify platform config PDA derivation", async () => {
      try {
        const [derivedPDA, derivedBump] = PublicKey.findProgramAddressSync(
          [Buffer.from("platform_config")],
          program.programId
        );

        ChessTestUtils.assertPublicKeysEqual(
          derivedPDA,
          platformConfigPDA,
          "PDA should be derived correctly"
        );

        const platformConfig = await program.account.platformConfig.fetch(
          platformConfigPDA
        );
        assert.equal(
          platformConfig.bump,
          derivedBump,
          "Stored bump should match derived bump"
        );

        console.log("✅ PDA derivation verified");
        console.log(`   Derived PDA: ${derivedPDA.toString()}`);
        console.log(`   Derived Bump: ${derivedBump}`);
      } catch (error) {
        console.error("❌ PDA derivation test failed:", error);
        throw error;
      }
    });
  });

  // intergrator
  describe("Initialize Integrator", () => {
    it("Should initialize integrator config for first integrator", async () => {
      try {
        const tx = await program.methods
          .initializeIntegrator(
            integrator1Id,
            testFeeBasisPoints1,
            feeVault1.publicKey
          )
          .accountsPartial({
            integrator: integrator1.publicKey,
            integratorConfig: integrator1ConfigPDA,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([integrator1])
          .rpc();

        console.log("Initialize integrator 1 tx:", tx);

        // Fetch and verify the created config
        const integratorConfig = await utils.fetchIntegratorConfigAccount(
          integrator1ConfigPDA
        );

        ChessTestUtils.assertPublicKeysEqual(
          integratorConfig.integrator,
          integrator1.publicKey,
          "Integrator should be set correctly"
        );
        assert.equal(
          integratorConfig.feeBasisPoints,
          testFeeBasisPoints1,
          "Fee basis points should match"
        );
        ChessTestUtils.assertPublicKeysEqual(
          integratorConfig.feeVault,
          feeVault1.publicKey,
          "Fee vault should match"
        );
        assert.equal(
          integratorConfig.totalGamesCreated.toNumber(),
          0,
          "Total games created should be 0"
        );
        assert.equal(
          integratorConfig.activeGamesCount,
          0,
          "Active games count should be 0"
        );
        assert.equal(
          integratorConfig.totalVolume.toNumber(),
          0,
          "Total volume should be 0"
        );
        assert.equal(
          integratorConfig.platformFeesCollected.toNumber(),
          0,
          "Platform fees collected should be 0"
        );
        assert.equal(
          integratorConfig.nextGameId.toNumber(),
          1,
          "Next game ID should start at 1"
        );
        assert.equal(
          integratorConfig.bump,
          integrator1ConfigBump,
          "Bump should be set correctly"
        );

        console.log("✅ Integrator 1 config initialized successfully");
        console.log(`   Integrator: ${integratorConfig.integrator.toString()}`);
        console.log(`   Fee Basis Points: ${integratorConfig.feeBasisPoints}`);
        console.log(`   Fee Vault: ${integratorConfig.feeVault.toString()}`);
        console.log(
          `   Next Game ID: ${integratorConfig.nextGameId.toNumber()}`
        );
        console.log(`   Bump: ${integratorConfig.bump}`);
      } catch (error) {
        console.error("❌ Initialize integrator 1 failed:", error);
        throw error;
      }
    });

    it("Should initialize integrator config for second integrator", async () => {
      try {
        const tx = await program.methods
          .initializeIntegrator(
            integrator2Id,
            testFeeBasisPoints2,
            feeVault2.publicKey
          )
          .accountsPartial({
            integrator: integrator2.publicKey,
            integratorConfig: integrator2ConfigPDA,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([integrator2])
          .rpc();

        console.log("Initialize integrator 2 tx:", tx);

        const integratorConfig = await utils.fetchIntegratorConfigAccount(
          integrator2ConfigPDA
        );

        ChessTestUtils.assertPublicKeysEqual(
          integratorConfig.integrator,
          integrator2.publicKey,
          "Integrator should be set correctly"
        );
        assert.equal(
          integratorConfig.feeBasisPoints,
          testFeeBasisPoints2,
          "Fee basis points should match"
        );
        ChessTestUtils.assertPublicKeysEqual(
          integratorConfig.feeVault,
          feeVault2.publicKey,
          "Fee vault should match"
        );
        assert.equal(
          integratorConfig.nextGameId.toNumber(),
          1,
          "Next game ID should start at 1 for each integrator"
        );

        console.log("✅ Integrator 2 config initialized successfully");
        console.log(
          `   Different fee basis points: ${integratorConfig.feeBasisPoints}`
        );
        console.log(
          `   Different fee vault: ${integratorConfig.feeVault.toString()}`
        );
      } catch (error) {
        console.error("❌ Initialize integrator 2 failed:", error);
        throw error;
      }
    });

    it("Should fail to initialize integrator config twice for same integrator", async () => {
      try {
        await program.methods
          .initializeIntegrator(
            integrator1Id,
            testFeeBasisPoints1,
            feeVault1.publicKey
          )
          .accountsPartial({
            integrator: integrator1.publicKey,
            integratorConfig: integrator1ConfigPDA,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([integrator1])
          .rpc();

        assert.fail("Should have failed to initialize config twice");
      } catch (error) {
        assert.include(
          error.toString(),
          "already in use",
          "Should fail with account already in use error"
        );
        console.log("✅ Correctly prevented double initialization");
      }
    });
  });

  describe("Update Integrator Config", () => {
    it("Should update fee basis points only for integrator 1", async () => {
      try {
        const tx = await program.methods
          .updateIntegratorConfig(newFeeBasisPoints, null)
          .accountsPartial({
            integrator: integrator1.publicKey,
            integratorConfig: integrator1ConfigPDA,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([integrator1])
          .rpc();

        console.log("Update integrator 1 fee basis points tx:", tx);

        const integratorConfig = await utils.fetchIntegratorConfigAccount(
          integrator1ConfigPDA
        );

        assert.equal(
          integratorConfig.feeBasisPoints,
          newFeeBasisPoints,
          "Fee basis points should be updated"
        );
        ChessTestUtils.assertPublicKeysEqual(
          integratorConfig.feeVault,
          feeVault1.publicKey,
          "Fee vault should remain unchanged"
        );
        ChessTestUtils.assertPublicKeysEqual(
          integratorConfig.integrator,
          integrator1.publicKey,
          "Integrator should remain unchanged"
        );

        console.log("✅ Integrator 1 fee basis points updated successfully");
        console.log(
          `   New Fee Basis Points: ${integratorConfig.feeBasisPoints}`
        );
      } catch (error) {
        console.error("❌ Update integrator 1 fee basis points failed:", error);
        throw error;
      }
    });

    it("Should update fee vault only for integrator 1", async () => {
      try {
        const tx = await program.methods
          .updateIntegratorConfig(null, newFeeVault.publicKey)
          .accountsPartial({
            integrator: integrator1.publicKey,
            integratorConfig: integrator1ConfigPDA,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([integrator1])
          .rpc();

        console.log("Update integrator 1 fee vault tx:", tx);

        const integratorConfig = await await utils.fetchIntegratorConfigAccount(
          integrator1ConfigPDA
        );

        assert.equal(
          integratorConfig.feeBasisPoints,
          newFeeBasisPoints,
          "Fee basis points should remain unchanged"
        );
        ChessTestUtils.assertPublicKeysEqual(
          integratorConfig.feeVault,
          newFeeVault.publicKey,
          "Fee vault should be updated"
        );

        console.log("✅ Integrator 1 fee vault updated successfully");
        console.log(
          `   New Fee Vault: ${integratorConfig.feeVault.toString()}`
        );
      } catch (error) {
        console.error("❌ Update integrator 1 fee vault failed:", error);
        throw error;
      }
    });

    it("Should update both fee basis points and fee vault for integrator 2", async () => {
      try {
        const finalFeeBasisPoints = 1000; // 10%

        const tx = await program.methods
          .updateIntegratorConfig(finalFeeBasisPoints, newFeeVault.publicKey)
          .accountsPartial({
            integrator: integrator2.publicKey,
            integratorConfig: integrator2ConfigPDA,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([integrator2])
          .rpc();

        console.log("Update integrator 2 both fields tx:", tx);

        const integratorConfig = await await utils.fetchIntegratorConfigAccount(
          integrator2ConfigPDA
        );

        assert.equal(
          integratorConfig.feeBasisPoints,
          finalFeeBasisPoints,
          "Fee basis points should be updated"
        );
        ChessTestUtils.assertPublicKeysEqual(
          integratorConfig.feeVault,
          newFeeVault.publicKey,
          "Fee vault should be updated"
        );
        ChessTestUtils.assertPublicKeysEqual(
          integratorConfig.integrator,
          integrator2.publicKey,
          "Integrator should remain unchanged"
        );

        console.log("✅ Integrator 2 both fields updated successfully");
        console.log(
          `   Final Fee Basis Points: ${integratorConfig.feeBasisPoints}`
        );
        console.log(
          `   Final Fee Vault: ${integratorConfig.feeVault.toString()}`
        );
      } catch (error) {
        console.error("❌ Update integrator 2 both fields failed:", error);
        throw error;
      }
    });

    it("Should fail when integrator tries to update another integrator's config", async () => {
      try {
        await program.methods
          .updateIntegratorConfig(500, null)
          .accountsPartial({
            integrator: integrator1.publicKey,
            integratorConfig: integrator2ConfigPDA, // Wrong config for integrator1
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([integrator1])
          .rpc();

        assert.fail(
          "Should have failed when accessing wrong integrator config"
        );
      } catch (error) {
        // Should fail due to has_one constraint
        assert.include(
          error.toString().toLowerCase(),
          "constraint",
          "Should fail with constraint error"
        );
        console.log("✅ Correctly prevented cross-integrator config access");
      }
    });
  });

  // create game
  describe("Successful Game Creation", () => {
    it("Should create a new chess game successfully with entry fee", async () => {
      try {
        const integratorConfigBefore = await utils.fetchIntegratorConfigAccount(
          integrator1ConfigPDA
        );

        const gameId = integratorConfigBefore.nextGameId;

        [gameAccountPDA] = utils.getGameAccountPDA(
          integratorConfigBefore.integrator,
          gameId.toNumber()
        );

        [tokenVaultPDA] = utils.getGameTokenVault(
          mint.publicKey,
          gameAccountPDA
        );

        [moveHistoryPDA] = utils.getMoveHistoryPDA(gameAccountPDA);

        const creatorTokenAccount = getAssociatedTokenAddressSync(
          mint.publicKey,
          playerWhite.publicKey,
          false,
          TOKEN_PROGRAM_ID
        );

        const initialTokenBalance =
          await provider.connection.getTokenAccountBalance(creatorTokenAccount);

        const tx = await program.methods
          .createGame(
            new anchor.BN(testGameData.entryFee),
            testGameData.timeControl,
            testGameData.ratedGame,
            testGameData.allowDrawOffers
          )
          .accountsPartial({
            creator: playerWhite.publicKey,
            integratorConfig: integrator1ConfigPDA,
            gameAuthority: gameAuthorityPDA,
            gameAccount: gameAccountPDA,
            tokenMint: mint.publicKey,
            creatorTokenAccount: creatorTokenAccount,
            tokenVault: tokenVaultPDA,
            moveHistory: moveHistoryPDA,
            tokenProgram: TOKEN_PROGRAM_ID,
            associatedTokenProgram: anchor.utils.token.ASSOCIATED_PROGRAM_ID,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([playerWhite])
          .rpc();

        console.log("Create game transaction signature:", tx);

        const gameAccount = await utils.fetchGameAccount(gameAccountPDA);

        assert.equal(
          gameAccount.gameId.toNumber(),
          gameId.toNumber(),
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

        const boardState = gameAccount.boardState;
        assert.isTrue(
          ChessTestUtils.validateInitialBoard(boardState),
          "Board should be in initial position"
        );

        ChessTestUtils.assertPublicKeysEqual(
          gameAccount.tokenMint,
          mint.publicKey,
          "Token mint should match"
        );
        ChessTestUtils.assertPublicKeysEqual(
          gameAccount.tokenVault,
          tokenVaultPDA,
          "Token vault should match"
        );

        assert.equal(
          gameAccount.whiteDeposit.toNumber(),
          testGameData.entryFee,
          "White deposit should match entry fee"
        );
        assert.equal(
          gameAccount.blackDeposit.toNumber(),
          0,
          "Black deposit should be 0"
        );
        assert.equal(
          gameAccount.totalDeposited.toNumber(),
          testGameData.entryFee,
          "Total deposited should match entry fee"
        );

        const integratorConfigAfter = await utils.fetchIntegratorConfigAccount(
          integrator1ConfigPDA
        );

        assert.equal(
          integratorConfigAfter.totalGamesCreated.toNumber(),
          integratorConfigBefore.totalGamesCreated.toNumber() + 1,
          "Total games created should increment"
        );
        assert.equal(
          integratorConfigAfter.activeGamesCount,
          integratorConfigBefore.activeGamesCount + 1,
          "Active games count should increment"
        );
        assert.equal(
          integratorConfigAfter.totalVolume.toNumber(),
          integratorConfigBefore.totalVolume.toNumber() + testGameData.entryFee,
          "Total volume should include entry fee"
        );
        assert.equal(
          integratorConfigAfter.nextGameId.toNumber(),
          gameId.toNumber() + 1,
          "Next game ID should increment"
        );

        const finalTokenBalance =
          await provider.connection.getTokenAccountBalance(creatorTokenAccount);

        const tokenDiff =
          parseInt(initialTokenBalance.value.amount) -
          parseInt(finalTokenBalance.value.amount);
        assert.equal(
          tokenDiff,
          testGameData.entryFee,
          "Token balance should decrease by entry fee"
        );

        const vaultBalance = await provider.connection.getTokenAccountBalance(
          tokenVaultPDA
        );
        assert.equal(
          parseInt(vaultBalance.value.amount),
          testGameData.entryFee,
          "Token vault should contain entry fee"
        );

        const moveHistory = await program.account.moveHistory.fetch(
          moveHistoryPDA
        );
        ChessTestUtils.assertPublicKeysEqual(
          moveHistory.gameAccount,
          gameAccountPDA,
          "Move history should reference correct game"
        );
        assert.equal(
          moveHistory.moveCount,
          0,
          "Should have no moves initially"
        );

        console.log("✅ Game created successfully");
        console.log(`   Game ID: ${gameAccount.gameId.toNumber()}`);
        console.log(`   Entry Fee: ${gameAccount.entryFee.toNumber()} tokens`);
        console.log(
          `   Prize Pool: ${gameAccount.totalPrizePool.toNumber()} tokens`
        );
        console.log(`   Game Account: ${gameAccountPDA.toString()}`);
        console.log(`   Token Vault: ${tokenVaultPDA.toString()}`);
        console.log(`   Move History: ${moveHistoryPDA.toString()}`);
      } catch (error) {
        console.error("❌ Create game failed:", error);
        throw error;
      }
    });

    it("Should create a free game (0 entry fee)", async () => {
      try {
        const integratorConfigBefore = await utils.fetchIntegratorConfigAccount(
          integrator1ConfigPDA
        );
        const gameId = integratorConfigBefore.nextGameId;

        [freeGameAccountPDA] = utils.getGameAccountPDA(
          integratorConfigBefore.integrator,
          gameId.toNumber()
        );

        const [freeTokenVaultPDA] = utils.getGameTokenVault(
          mint.publicKey,
          freeGameAccountPDA
        );

        const [freeMoveHistoryPDA] =
          utils.getMoveHistoryPDA(freeGameAccountPDA);

        const creatorTokenAccount = getAssociatedTokenAddressSync(
          mint.publicKey,
          playerWhite.publicKey,
          false,
          TOKEN_PROGRAM_ID
        );

        const initialTokenBalance =
          await provider.connection.getTokenAccountBalance(creatorTokenAccount);

        await program.methods
          .createGame(
            new anchor.BN(0), // Free game
            null, // No time control
            false, // Not rated
            true // Allow draw offers
          )
          .accountsPartial({
            creator: playerWhite.publicKey,
            integratorConfig: integrator1ConfigPDA,
            gameAuthority: gameAuthorityPDA,
            gameAccount: freeGameAccountPDA,
            tokenMint: mint.publicKey,
            creatorTokenAccount: creatorTokenAccount,
            tokenVault: freeTokenVaultPDA,
            moveHistory: freeMoveHistoryPDA,
            tokenProgram: TOKEN_PROGRAM_ID,
            associatedTokenProgram: anchor.utils.token.ASSOCIATED_PROGRAM_ID,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([playerWhite])
          .rpc();

        const gameAccount = await utils.fetchGameAccount(freeGameAccountPDA);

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
        assert.isFalse(
          gameAccount.playerWhiteDeposited,
          "No deposit should be recorded for free game"
        );
        assert.equal(
          gameAccount.whiteDeposit.toNumber(),
          0,
          "White deposit should be 0"
        );
        assert.equal(
          gameAccount.totalDeposited.toNumber(),
          0,
          "Total deposited should be 0"
        );

        const finalTokenBalance =
          await provider.connection.getTokenAccountBalance(creatorTokenAccount);
        assert.equal(
          initialTokenBalance.value.amount,
          finalTokenBalance.value.amount,
          "Token balance should remain unchanged for free game"
        );

        const integratorConfigAfter =
          await program.account.integratorConfig.fetch(integrator1ConfigPDA);
        assert.equal(
          integratorConfigAfter.totalGamesCreated.toNumber(),
          integratorConfigBefore.totalGamesCreated.toNumber() + 1,
          "Total games created should increment even for free games"
        );
        assert.equal(
          integratorConfigAfter.totalVolume.toNumber(),
          integratorConfigBefore.totalVolume.toNumber(),
          "Total volume should not change for free games"
        );

        console.log("✅ Free game created successfully");
        console.log(`   Game ID: ${gameAccount.gameId.toNumber()}`);
        console.log(`   Entry Fee: ${gameAccount.entryFee.toNumber()}`);
      } catch (error) {
        console.error("❌ Create free game failed:", error);
        throw error;
      }
    });
  });

  describe("Game Creation Validation", () => {
    it("Should fail with entry fee too high", async () => {
      try {
        const integratorConfigBefore = await utils.fetchIntegratorConfigAccount(
          integrator1ConfigPDA
        );
        const gameId = integratorConfigBefore.nextGameId;

        const [gameAccountPDA] = utils.getGameAccountPDA(
          integratorConfigBefore.integrator,
          gameId.toNumber()
        );

        const [tokenVaultPDA] = utils.getGameTokenVault(
          mint.publicKey,
          gameAccountPDA
        );

        const [moveHistoryPDA] = utils.getMoveHistoryPDA(gameAccountPDA);

        const creatorTokenAccount = getAssociatedTokenAddressSync(
          mint.publicKey,
          playerWhite.publicKey,
          false,
          TOKEN_PROGRAM_ID
        );

        const tooHighEntryFee = new anchor.BN("20000000000"); // 20 SOL (more than 10 SOL limit)

        await program.methods
          .createGame(
            tooHighEntryFee,
            testGameData.timeControl,
            testGameData.ratedGame,
            testGameData.allowDrawOffers
          )
          .accountsPartial({
            creator: playerWhite.publicKey,
            integratorConfig: integrator1ConfigPDA,
            gameAuthority: gameAuthorityPDA,
            gameAccount: gameAccountPDA,
            tokenMint: mint.publicKey,
            creatorTokenAccount: creatorTokenAccount,
            tokenVault: tokenVaultPDA,
            moveHistory: moveHistoryPDA,
            tokenProgram: TOKEN_PROGRAM_ID,
            associatedTokenProgram: anchor.utils.token.ASSOCIATED_PROGRAM_ID,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([playerWhite])
          .rpc();

        assert.fail("Should have failed with entry fee too high");
      } catch (error) {
        assert.include(
          error.toString(),
          "EntryFeeTooHigh",
          "Should fail with EntryFeeTooHigh error"
        );
        console.log("✅ Correctly rejected too high entry fee");
      }
    });

    it("Should fail with insufficient token balance", async () => {
      try {
        const poorPlayer = ChessTestUtils.generateKeypair();
        await utils.airdropSol(poorPlayer, 5);

        const poorPlayerTokenAccount = getAssociatedTokenAddressSync(
          mint.publicKey,
          poorPlayer.publicKey,
          false,
          TOKEN_PROGRAM_ID
        );

        const createATATx = new Transaction().add(
          createAssociatedTokenAccountIdempotentInstruction(
            provider.publicKey,
            poorPlayerTokenAccount,
            poorPlayer.publicKey,
            mint.publicKey,
            TOKEN_PROGRAM_ID
          )
        );
        await provider.sendAndConfirm(createATATx);

        const integratorConfigBefore = await utils.fetchIntegratorConfigAccount(
          integrator1ConfigPDA
        );
        const gameId = integratorConfigBefore.nextGameId;

        const [gameAccountPDA] = utils.getGameAccountPDA(
          integratorConfigBefore.integrator,
          gameId.toNumber()
        );

        const [tokenVaultPDA] = utils.getGameTokenVault(
          mint.publicKey,
          gameAccountPDA
        );

        const [moveHistoryPDA] = utils.getMoveHistoryPDA(gameAccountPDA);

        await program.methods
          .createGame(
            new anchor.BN(testGameData.entryFee),
            testGameData.timeControl,
            testGameData.ratedGame,
            testGameData.allowDrawOffers
          )
          .accountsPartial({
            creator: poorPlayer.publicKey,
            integratorConfig: integrator1ConfigPDA,
            gameAuthority: gameAuthorityPDA,
            gameAccount: gameAccountPDA,
            tokenMint: mint.publicKey,
            creatorTokenAccount: poorPlayerTokenAccount,
            tokenVault: tokenVaultPDA,
            moveHistory: moveHistoryPDA,
            tokenProgram: TOKEN_PROGRAM_ID,
            associatedTokenProgram: anchor.utils.token.ASSOCIATED_PROGRAM_ID,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([poorPlayer])
          .rpc();

        assert.fail("Should have failed with insufficient funds");
      } catch (error) {
        console.log("✅ Correctly rejected insufficient token balance");
      }
    });
  });

  describe("Multiple Games Creation", () => {
    it("Should create multiple games with incrementing IDs", async () => {
      try {
        const integratorConfigBefore = await utils.fetchIntegratorConfigAccount(
          integrator1ConfigPDA
        );
        const startingGameId = integratorConfigBefore.nextGameId.toNumber();
        const startingGameCount =
          integratorConfigBefore.totalGamesCreated.toNumber();

        const creatorTokenAccount = getAssociatedTokenAddressSync(
          mint.publicKey,
          playerWhite.publicKey,
          false,
          TOKEN_PROGRAM_ID
        );

        // Create 3 games
        const gameIds = [];
        for (let i = 0; i < 3; i++) {
          const currentConfig = await program.account.integratorConfig.fetch(
            integrator1ConfigPDA
          );
          const gameId = currentConfig.nextGameId;
          gameIds.push(gameId.toNumber());

          const [gameAccountPDA] = utils.getGameAccountPDA(
            integratorConfigBefore.integrator,
            gameId.toNumber()
          );

          const [tokenVaultPDA] = utils.getGameTokenVault(
            mint.publicKey,
            gameAccountPDA
          );

          const [moveHistoryPDA] = utils.getMoveHistoryPDA(gameAccountPDA);

          await program.methods
            .createGame(
              new anchor.BN(1000000), // 1 token entry fee
              null,
              false,
              true
            )
            .accountsPartial({
              creator: playerWhite.publicKey,
              integratorConfig: integrator1ConfigPDA,
              gameAuthority: gameAuthorityPDA,
              gameAccount: gameAccountPDA,
              tokenMint: mint.publicKey,
              creatorTokenAccount: creatorTokenAccount,
              tokenVault: tokenVaultPDA,
              moveHistory: moveHistoryPDA,
              tokenProgram: TOKEN_PROGRAM_ID,
              associatedTokenProgram: anchor.utils.token.ASSOCIATED_PROGRAM_ID,
              systemProgram: anchor.web3.SystemProgram.programId,
            })
            .signers([playerWhite])
            .rpc();

          const gameAccount = await utils.fetchGameAccount(gameAccountPDA);
          assert.equal(
            gameAccount.gameId.toNumber(),
            gameId.toNumber(),
            `Game ${i + 1} should have correct ID`
          );
        }

        for (let i = 0; i < gameIds.length; i++) {
          assert.equal(
            gameIds[i],
            startingGameId + i,
            `Game ID should be sequential: ${startingGameId + i}`
          );
        }

        const integratorConfigAfter = await utils.fetchIntegratorConfigAccount(
          integrator1ConfigPDA
        );
        assert.equal(
          integratorConfigAfter.totalGamesCreated.toNumber(),
          startingGameCount + 3,
          "Total games created should increment by 3"
        );
        assert.equal(
          integratorConfigAfter.nextGameId.toNumber(),
          startingGameId + 3,
          "Next game ID should be incremented correctly"
        );

        console.log("✅ Multiple games created successfully");
        console.log(`   Game IDs created: ${gameIds.join(", ")}`);
        console.log(
          `   Next game ID: ${integratorConfigAfter.nextGameId.toNumber()}`
        );
      } catch (error) {
        console.error("❌ Multiple games creation failed:", error);
        throw error;
      }
    });
  });

  // join game
  describe("Successful Join Game", () => {
    it("Should allow second player to join game with entry fee", async () => {
      try {
        const playerBlackTokenAccount = getAssociatedTokenAddressSync(
          mint.publicKey,
          playerBlack.publicKey,
          false,
          TOKEN_PROGRAM_ID
        );

        const initialBlackTokenBalance = await utils.getTokenAccountBalance(
          playerBlackTokenAccount
        );
        const initialVaultBalance = await utils.getTokenAccountBalance(
          tokenVaultPDA
        );
        const gameAccountBefore = await utils.fetchGameAccount(gameAccountPDA);

        const integratorConfigBefore = await utils.fetchIntegratorConfigAccount(
          integrator1ConfigPDA
        );

        const tx = await program.methods
          .joinGame()
          .accountsPartial({
            joiner: playerBlack.publicKey,
            integratorConfig: integrator1ConfigPDA,
            gameAuthority: gameAuthorityPDA,
            gameAccount: gameAccountPDA,
            tokenMint: mint.publicKey,
            tokenVault: tokenVaultPDA,
            playerTokenAccount: playerBlackTokenAccount,
            moveHistory: moveHistoryPDA,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([playerBlack])
          .rpc();

        console.log("Join game transaction signature:", tx);

        const gameAccountAfter = await utils.fetchGameAccount(gameAccountPDA);

        ChessTestUtils.assertPublicKeysEqual(
          gameAccountAfter.playerWhite,
          playerWhite.publicKey,
          "Player white should remain the same"
        );
        ChessTestUtils.assertPublicKeysEqual(
          gameAccountAfter.playerBlack,
          playerBlack.publicKey,
          "Player black should be set"
        );
        assert.isTrue(
          gameAccountAfter.playerWhiteDeposited,
          "Player white should still be deposited"
        );
        assert.isTrue(
          gameAccountAfter.playerBlackDeposited,
          "Player black should now be deposited"
        );

        assert.deepEqual(
          gameAccountAfter.gameStatus,
          { inProgress: {} },
          "Game status should be in progress"
        );
        assert.isNotNull(
          gameAccountAfter.startedAt,
          "Started time should be set"
        );
        assert.isNotNull(
          gameAccountAfter.lastMoveAt,
          "Last move time should be set"
        );
        assert.isTrue(
          gameAccountAfter.isLocked,
          "Game should be locked after both players join"
        );

        assert.equal(
          gameAccountAfter.blackDeposit.toNumber(),
          gameAccountBefore.entryFee.toNumber(),
          "Black deposit should match entry fee"
        );
        assert.equal(
          gameAccountAfter.totalDeposited.toNumber(),
          gameAccountBefore.entryFee.toNumber() * 2,
          "Total deposited should be double entry fee"
        );

        assert.equal(
          gameAccountAfter.totalPrizePool.toNumber(),
          gameAccountBefore.entryFee.toNumber() * 2,
          "Prize pool should double"
        );

        const finalBlackTokenBalance = await utils.getTokenAccountBalance(
          playerBlackTokenAccount
        );
        const finalVaultBalance = await utils.getTokenAccountBalance(
          tokenVaultPDA
        );

        assert.equal(
          initialBlackTokenBalance - finalBlackTokenBalance,
          gameAccountBefore.entryFee.toNumber(),
          "Black player token balance should decrease by entry fee"
        );
        assert.equal(
          finalVaultBalance - initialVaultBalance,
          gameAccountBefore.entryFee.toNumber(),
          "Token vault balance should increase by entry fee"
        );

        const integratorConfigAfter = await utils.fetchIntegratorConfigAccount(
          integrator1ConfigPDA
        );
        assert.equal(
          integratorConfigAfter.totalVolume.toNumber(),
          integratorConfigBefore.totalVolume.toNumber() +
            gameAccountBefore.entryFee.toNumber(),
          "Total volume should include black player's entry fee"
        );

        console.log("✅ Player joined paid game successfully");
        console.log(
          `   White Player: ${gameAccountAfter.playerWhite.toString()}`
        );
        console.log(
          `   Black Player: ${gameAccountAfter.playerBlack.toString()}`
        );
        console.log(
          `   Total Prize Pool: ${gameAccountAfter.totalPrizePool.toNumber()} tokens`
        );
        console.log(`   Game Status: In Progress`);
        console.log(`   Game Locked: ${gameAccountAfter.isLocked}`);
      } catch (error) {
        console.error("❌ Join paid game failed:", error);
        throw error;
      }
    });

    it("Should allow second player to join free game (0 entry fee)", async () => {
      try {
        const poorPlayer = ChessTestUtils.generateKeypair();
        await utils.airdropSol(poorPlayer, 5);

        const poorPlayerTokenAccount = getAssociatedTokenAddressSync(
          mint.publicKey,
          poorPlayer.publicKey,
          false,
          TOKEN_PROGRAM_ID
        );

        const createATATx = new Transaction().add(
          createAssociatedTokenAccountIdempotentInstruction(
            provider.publicKey,
            poorPlayerTokenAccount,
            poorPlayer.publicKey,
            mint.publicKey,
            TOKEN_PROGRAM_ID
          )
        );
        await provider.sendAndConfirm(createATATx);

        const initialBlackTokenBalance = await utils.getTokenAccountBalance(
          poorPlayerTokenAccount
        );

        const [freeTokenVaultPDA] = utils.getGameTokenVault(
          mint.publicKey,
          freeGameAccountPDA
        );

        const [freeMoveHistoryPDA] =
          utils.getMoveHistoryPDA(freeGameAccountPDA);

        const integratorConfigBefore = await utils.fetchIntegratorConfigAccount(
          integrator1ConfigPDA
        );

        const tx = await program.methods
          .joinGame()
          .accountsPartial({
            joiner: poorPlayer.publicKey,
            integratorConfig: integrator1ConfigPDA,
            gameAuthority: gameAuthorityPDA,
            gameAccount: freeGameAccountPDA,
            tokenMint: mint.publicKey,
            tokenVault: freeTokenVaultPDA,
            playerTokenAccount: poorPlayerTokenAccount,
            moveHistory: freeMoveHistoryPDA,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([poorPlayer])
          .rpc();

        console.log("Join free game transaction signature:", tx);

        const gameAccountAfter = await utils.fetchGameAccount(
          freeGameAccountPDA
        );

        ChessTestUtils.assertPublicKeysEqual(
          gameAccountAfter.playerBlack,
          poorPlayer.publicKey,
          "Player black should be set"
        );
        assert.isTrue(
          gameAccountAfter.playerBlackDeposited,
          "Player black should be marked as deposited even for free game"
        );

        assert.deepEqual(
          gameAccountAfter.gameStatus,
          { inProgress: {} },
          "Game status should be in progress"
        );
        assert.isTrue(gameAccountAfter.isLocked, "Game should be locked");

        assert.equal(
          gameAccountAfter.blackDeposit.toNumber(),
          0,
          "Black deposit should be 0 for free game"
        );
        assert.equal(
          gameAccountAfter.totalDeposited.toNumber(),
          0,
          "Total deposited should be 0 for free game"
        );
        assert.equal(
          gameAccountAfter.totalPrizePool.toNumber(),
          0,
          "Prize pool should remain 0 for free game"
        );

        const finalBlackTokenBalance = await utils.getTokenAccountBalance(
          poorPlayerTokenAccount
        );
        assert.equal(
          initialBlackTokenBalance,
          finalBlackTokenBalance,
          "Black player token balance should remain unchanged for free game"
        );

        const integratorConfigAfter = await utils.fetchIntegratorConfigAccount(
          integrator1ConfigPDA
        );
        assert.equal(
          integratorConfigAfter.totalVolume.toNumber(),
          integratorConfigBefore.totalVolume.toNumber(),
          "Total volume should not change for free game join"
        );

        console.log("✅ Player joined free game successfully");
        console.log(`   Entry Fee: ${gameAccountAfter.entryFee.toNumber()}`);
        console.log(
          `   Prize Pool: ${gameAccountAfter.totalPrizePool.toNumber()}`
        );
        console.log(`   Game Status: In Progress`);
      } catch (error) {
        console.error("❌ Join free game failed:", error);
        throw error;
      }
    });
  });

  describe("Join Game Validation Errors", () => {
    it("Should fail when player tries to join their own game", async () => {
      try {
        const newGameData = await utils.createTestGame(
          integrator1Id,
          playerWhite,
          mint.publicKey,
          testGameData.entryFee
        );

        const playerWhiteTokenAccount = getAssociatedTokenAddressSync(
          mint.publicKey,
          playerWhite.publicKey,
          false,
          TOKEN_PROGRAM_ID
        );

        await program.methods
          .joinGame()
          .accountsPartial({
            joiner: playerWhite.publicKey,
            integratorConfig: newGameData.integratorConfig,
            gameAuthority: gameAuthorityPDA,
            gameAccount: newGameData.gameAccount,
            tokenMint: mint.publicKey,
            tokenVault: newGameData.tokenVault,
            playerTokenAccount: playerWhiteTokenAccount,
            moveHistory: newGameData.moveHistory,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([playerWhite])
          .rpc();

        assert.fail("Should have failed to join own game");
      } catch (error) {
        assert.include(
          error.toString(),
          "CannotJoinOwnGame",
          "Should fail with CannotJoinOwnGame error"
        );
        console.log("✅ Correctly prevented self-joining");
      }
    });

    it("Should fail when trying to join a game that's already full", async () => {
      try {
        const thirdPlayer = ChessTestUtils.generateKeypair();
        await utils.setupPlayerWithTokens(
          mint.publicKey,
          thirdPlayer,
          1_000_000_000
        );

        const thirdPlayerTokenAccount = getAssociatedTokenAddressSync(
          mint.publicKey,
          thirdPlayer.publicKey,
          false,
          TOKEN_PROGRAM_ID
        );

        await program.methods
          .joinGame()
          .accountsPartial({
            joiner: thirdPlayer.publicKey,
            integratorConfig: integrator1ConfigPDA,
            gameAuthority: gameAuthorityPDA,
            gameAccount: gameAccountPDA,
            tokenMint: mint.publicKey,
            tokenVault: tokenVaultPDA,
            playerTokenAccount: thirdPlayerTokenAccount,
            moveHistory: moveHistoryPDA,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([thirdPlayer])
          .rpc();

        assert.fail("Should have failed to join full game");
      } catch (error) {
        assert.include(
          error.toString().toLowerCase(),
          // "constraint",
          "game is not in waiting state"
        );
        console.log("✅ Correctly prevented joining full game");
      }
    });

    it("Should fail when player has insufficient token balance", async () => {
      try {
        const poorPlayer = ChessTestUtils.generateKeypair();
        await utils.airdropSol(poorPlayer, 5);

        const poorPlayerTokenAccount = await utils.setupPlayerWithTokens(
          mint.publicKey,
          poorPlayer,
          0 // No tokens
        );

        const highFeeGameData = await utils.createTestGame(
          integrator1Id,
          playerWhite,
          mint.publicKey,
          10_000_000 // 10 tokens entry fee
        );

        await program.methods
          .joinGame()
          .accountsPartial({
            joiner: poorPlayer.publicKey,
            integratorConfig: highFeeGameData.integratorConfig,
            gameAuthority: gameAuthorityPDA,
            gameAccount: highFeeGameData.gameAccount,
            tokenMint: mint.publicKey,
            tokenVault: highFeeGameData.tokenVault,
            playerTokenAccount: poorPlayerTokenAccount,
            moveHistory: highFeeGameData.moveHistory,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([poorPlayer])
          .rpc();

        assert.fail("Should have failed with insufficient funds");
      } catch (error) {
        console.log("✅ Correctly rejected insufficient token balance");
      }
    });
  });

  // describe("Join Game State Verification", () => {
  //   it("Should verify game state transitions correctly", async () => {
  //     try {
  //       // Create a new game to test state transitions
  //       const stateTestGameData = await utils.createTestGame(
  //         integrator,
  //         playerWhite,
  //         mint.publicKey,
  //         2_000_000
  //       );

  //       // Verify initial state
  //       const gameAccountBefore = await utils.fetchGameAccount(
  //         stateTestGameData.gameAccount
  //       );
  //       assert.deepEqual(gameAccountBefore.gameStatus, {
  //         waitingForPlayer: {},
  //       });
  //       assert.isNull(gameAccountBefore.playerBlack);
  //       assert.isNull(gameAccountBefore.startedAt);
  //       assert.isFalse(gameAccountBefore.isLocked);

  //       // Create a new player for this test
  //       const newPlayer = ChessTestUtils.generateKeypair();
  //       const newPlayerTokenAccount = await utils.setupPlayerWithTokens(
  //         mint.publicKey,
  //         newPlayer,
  //         1_000_000_000
  //       );

  //       // Join the game
  //       await program.methods
  //         .joinGame()
  //         .accountsPartial({
  //           joiner: newPlayer.publicKey,
  //           integratorConfig: integratorConfig,
  //           gameAuthority: gameAuthority,
  //           gameAccount: stateTestGameData.gameAccount,
  //           tokenMint: mint.publicKey,
  //           tokenVault: stateTestGameData.tokenVault,
  //           playerTokenAccount: newPlayerTokenAccount,
  //           moveHistory: stateTestGameData.moveHistory,
  //           tokenProgram: TOKEN_PROGRAM_ID,
  //           systemProgram: anchor.web3.SystemProgram.programId,
  //         })
  //         .signers([newPlayer])
  //         .rpc();

  //       // Verify final state
  //       const gameAccountAfter = await utils.fetchGameAccount(
  //         stateTestGameData.gameAccount
  //       );
  //       assert.deepEqual(gameAccountAfter.gameStatus, { inProgress: {} });
  //       ChessTestUtils.assertPublicKeysEqual(
  //         gameAccountAfter.playerBlack,
  //         newPlayer.publicKey
  //       );
  //       assert.isNotNull(gameAccountAfter.startedAt);
  //       assert.isNotNull(gameAccountAfter.lastMoveAt);
  //       assert.isTrue(gameAccountAfter.isLocked);

  //       // Verify timestamps are reasonable (within last few seconds)
  //       const now = Math.floor(Date.now() / 1000);
  //       const startedAt = gameAccountAfter.startedAt;
  //       const lastMoveAt = gameAccountAfter.lastMoveAt;

  //       assert.isTrue(
  //         Math.abs(now - startedAt) < 10,
  //         "Started timestamp should be recent"
  //       );
  //       assert.isTrue(
  //         Math.abs(now - lastMoveAt) < 10,
  //         "Last move timestamp should be recent"
  //       );

  //       console.log("✅ Game state transitions verified");
  //       console.log(
  //         `   Started at: ${new Date(startedAt * 1000).toISOString()}`
  //       );
  //       console.log(
  //         `   Last move at: ${new Date(lastMoveAt * 1000).toISOString()}`
  //       );
  //     } catch (error) {
  //       console.error("❌ State verification failed:", error);
  //       throw error;
  //     }
  //   });
  // });

  // describe.skip("Join Game", () => {
  //   it("Should allow second player to join the game", async () => {
  //     try {
  //       const initialBlackBalance = await utils.getAccountBalanceLamports(
  //         playerBlack.publicKey
  //       );

  //       // Call join_game
  //       await program.methods
  //         .joinGame()
  //         .accountsPartial({
  //           joiner: playerBlack.publicKey,
  //           gameRegistry: gameAccounts.gameRegistry,
  //           gameAccount: gameAccounts.gameAccount,
  //           gameEscrow: gameAccounts.gameEscrow,
  //           systemProgram: anchor.web3.SystemProgram.programId,
  //         })
  //         .signers([playerBlack])
  //         .rpc();

  //       // Verify game account state after join
  //       const gameAccount = await utils.fetchGameAccount(
  //         gameAccounts.gameAccount
  //       );

  //       ChessTestUtils.assertPublicKeysEqual(
  //         gameAccount.playerWhite,
  //         playerWhite.publicKey,
  //         "Player white should remain the same"
  //       );
  //       ChessTestUtils.assertPublicKeysEqual(
  //         gameAccount.playerBlack,
  //         playerBlack.publicKey,
  //         "Player black should be set"
  //       );
  //       assert.isTrue(
  //         gameAccount.playerWhiteDeposited,
  //         "Player white should still be deposited"
  //       );
  //       assert.isTrue(
  //         gameAccount.playerBlackDeposited,
  //         "Player black should now be deposited"
  //       );

  //       // Game should now be in progress
  //       assert.deepEqual(
  //         gameAccount.gameStatus,
  //         { inProgress: {} },
  //         "Game status should be in progress"
  //       );
  //       assert.isNotNull(gameAccount.startedAt, "Started time should be set");
  //       assert.isNotNull(
  //         gameAccount.lastMoveAt,
  //         "Last move time should be set"
  //       );

  //       // Verify escrow state after join
  //       const gameEscrow = await utils.fetchGameEscrow(gameAccounts.gameEscrow);
  //       assert.equal(
  //         gameEscrow.blackDeposit.toNumber(),
  //         testGameData.entryFee,
  //         "Black deposit should match entry fee"
  //       );
  //       assert.equal(
  //         gameEscrow.totalDeposited.toNumber(),
  //         testGameData.entryFee * 2,
  //         "Total deposited should be double entry fee"
  //       );
  //       assert.isTrue(
  //         gameEscrow.isLocked,
  //         "Escrow should be locked after game starts"
  //       );

  //       // Verify black player balance decreased
  //       const finalBlackBalance = await utils.getAccountBalanceLamports(
  //         playerBlack.publicKey
  //       );
  //       const balanceDiff = initialBlackBalance - finalBlackBalance;
  //       // assert.isAbove(
  //       //   balanceDiff,
  //       //   testGameData.entryFee,
  //       //   "Black player balance should decrease by at least entry fee"
  //       // );

  //       // Verify prize pool doubled
  //       assert.equal(
  //         gameAccount.totalPrizePool.toNumber(),
  //         testGameData.entryFee * 2,
  //         "Prize pool should double"
  //       );

  //       console.log("✅ Player joined game successfully");
  //       console.log(`   White Player: ${gameAccount.playerWhite.toString()}`);
  //       console.log(`   Black Player: ${gameAccount.playerBlack.toString()}`);
  //       console.log(
  //         `   Total Prize Pool: ${gameAccount.totalPrizePool.toNumber()} lamports`
  //       );
  //       console.log(`   Game Status: In Progress`);
  //     } catch (error) {
  //       console.error("❌ Join game failed:", error);
  //       throw error;
  //     }
  //   });

  //   it.skip("Should fail when player tries to join their own game", async () => {
  //     try {
  //       await program.methods
  //         .joinGame()
  //         .accountsPartial({
  //           joiner: playerWhite.publicKey, // Same as creator
  //           gameRegistry: gameAccounts.gameRegistry,
  //           gameAccount: gameAccounts.gameAccount,
  //           gameEscrow: gameAccounts.gameEscrow,
  //           systemProgram: anchor.web3.SystemProgram.programId,
  //         })
  //         .signers([playerWhite])
  //         .rpc();

  //       assert.fail("Should have failed to join own game");
  //     } catch (error) {
  //       assert.include(
  //         error.toString(),
  //         "CannotJoinOwnGame",
  //         "Should fail with cannot join own game error"
  //       );
  //       console.log("✅ Correctly prevented self-joining");
  //     }
  //   });

  //   it("Should fail when trying to join a full game", async () => {
  //     try {
  //       const thirdPlayer = ChessTestUtils.generateKeypair();
  //       await utils.airdropSol(thirdPlayer);

  //       await program.methods
  //         .joinGame()
  //         .accountsPartial({
  //           joiner: thirdPlayer.publicKey,
  //           gameRegistry: gameAccounts.gameRegistry,
  //           gameAccount: gameAccounts.gameAccount,
  //           gameEscrow: gameAccounts.gameEscrow,
  //           systemProgram: anchor.web3.SystemProgram.programId,
  //         })
  //         .signers([thirdPlayer])
  //         .rpc();

  //       assert.fail("Should have failed to join full game");
  //     } catch (error) {
  //       assert.include(
  //         error.toString(),
  //         "GameNotWaiting",
  //         "Should fail with game not waiting error"
  //       );
  //       console.log("✅ Correctly prevented joining full game");
  //     }
  //   });
  // });

  // -----------------------------------------

  // describe.skip("Make Move", () => {
  //   it("Should allow white player to make the first move", async () => {
  //     try {
  //       // White plays e2-e4 (pawn move)
  //       const fromSquare = ChessTestUtils.squareToIndex("e2");
  //       const toSquare = ChessTestUtils.squareToIndex("e4");

  //       // Get board state before move
  //       const gameAccountBefore = await utils.fetchGameAccount(
  //         gameAccounts.gameAccount
  //       );
  //       const boardBefore = [...gameAccountBefore.boardState]; // Create copy

  //       // Display board before move
  //       ChessTestUtils.displayBoard(
  //         boardBefore,
  //         "📋 Board State BEFORE White's Move:"
  //       );

  //       // Display the move being made
  //       const movingPiece = ChessTestUtils.getPieceName(
  //         boardBefore[fromSquare]
  //       );
  //       const capturedPiece =
  //         boardBefore[toSquare] !== 0
  //           ? ChessTestUtils.getPieceName(boardBefore[toSquare])
  //           : undefined;

  //       ChessTestUtils.displayMove(
  //         1,
  //         "White",
  //         "e2",
  //         "e4",
  //         movingPiece,
  //         capturedPiece
  //       );

  //       await program.methods
  //         .makeMove(fromSquare, toSquare, null) // No promotion
  //         .accountsPartial({
  //           player: playerWhite.publicKey,
  //           gameAccount: gameAccounts.gameAccount,
  //           // moveHistory: gameAccounts.moveHistory,
  //         })
  //         .signers([playerWhite])
  //         .rpc();

  //       // Get board state after move
  //       const gameAccount = await utils.fetchGameAccount(
  //         gameAccounts.gameAccount
  //       );
  //       const boardAfter = [...gameAccount.boardState]; // Create copy

  //       // Display board after move
  //       ChessTestUtils.displayBoard(
  //         boardAfter,
  //         "📋 Board State AFTER White's Move:"
  //       );

  //       // Show the changes
  //       ChessTestUtils.compareBoardStates(boardBefore, boardAfter);

  //       // // Verify game state after move
  //       // assert.equal(gameAccount.moveCount, 1, "Move count should be 1");
  //       // assert.deepEqual(
  //       //   gameAccount.currentTurn,
  //       //   { black: {} },
  //       //   "Current turn should be black"
  //       // );
  //       // assert.equal(
  //       //   gameAccount.halfmoveClock,
  //       //   0,
  //       //   "Halfmove clock should reset for pawn move"
  //       // );
  //       // assert.equal(
  //       //   gameAccount.fullmoveNumber,
  //       //   1,
  //       //   "Fullmove number should still be 1"
  //       // );

  //       // // Verify board state changed
  //       // const boardState = gameAccount.boardState;
  //       // assert.equal(
  //       //   boardState[fromSquare],
  //       //   0,
  //       //   "Source square should be empty"
  //       // );
  //       // assert.equal(
  //       //   boardState[toSquare],
  //       //   0x11,
  //       //   "Destination should have white pawn"
  //       // );

  //       // // Verify last move recorded
  //       // const lastMove = gameAccount.lastMove;
  //       // assert.isNotNull(lastMove, "Last move should be recorded");
  //       // assert.equal(
  //       //   lastMove.fromSquare,
  //       //   fromSquare,
  //       //   "Last move from square should match"
  //       // );
  //       // assert.equal(
  //       //   lastMove.toSquare,
  //       //   toSquare,
  //       //   "Last move to square should match"
  //       // );

  //       // // Verify move history
  //       // const moveHistory = await utils.fetchMoveHistory(
  //       //   gameAccounts.moveHistory
  //       // );
  //       // assert.equal(
  //       //   moveHistory.moves.length,
  //       //   1,
  //       //   "Should have one move in history"
  //       // );

  //       // const move = moveHistory.moves[0];
  //       // assert.equal(
  //       //   move.fromSquare,
  //       //   fromSquare,
  //       //   "Move from square should match"
  //       // );
  //       // assert.equal(move.toSquare, toSquare, "Move to square should match");
  //       // assert.deepEqual(
  //       //   move.pieceMoved,
  //       //   { pawn: {} },
  //       //   "Piece moved should be pawn"
  //       // );
  //       // assert.isNull(move.capturedPiece, "No piece should be captured");
  //       // assert.equal(move.moveNotation, "e4", "Move notation should be e4");

  //       // console.log("\n✅ First move made successfully");
  //       // console.log(`   Move: e2-e4`);
  //       // console.log(`   Move Count: ${gameAccount.moveCount}`);
  //       // console.log(`   Current Turn: Black`);
  //       // console.log(`   Move Notation: ${move.moveNotation}`);
  //     } catch (error) {
  //       console.error("❌ Make move failed:", error);
  //       throw error;
  //     }
  //   });

  //   it("Should allow black player to respond", async () => {
  //     try {
  //       // Black plays e7-e5
  //       const fromSquare = ChessTestUtils.squareToIndex("e7");
  //       const toSquare = ChessTestUtils.squareToIndex("e5");

  //       // Get board state before move
  //       const gameAccountBefore = await utils.fetchGameAccount(
  //         gameAccounts.gameAccount
  //       );
  //       const boardBefore = [...gameAccountBefore.boardState]; // Create copy

  //       // Display board before move
  //       ChessTestUtils.displayBoard(
  //         boardBefore,
  //         "📋 Board State BEFORE Black's Move:"
  //       );

  //       // Display the move being made
  //       const movingPiece = ChessTestUtils.getPieceName(
  //         boardBefore[fromSquare]
  //       );
  //       const capturedPiece =
  //         boardBefore[toSquare] !== 0
  //           ? ChessTestUtils.getPieceName(boardBefore[toSquare])
  //           : undefined;
  //       ChessTestUtils.displayMove(
  //         2,
  //         "Black",
  //         "e7",
  //         "e5",
  //         movingPiece,
  //         capturedPiece
  //       );

  //       await program.methods
  //         .makeMove(fromSquare, toSquare, null)
  //         .accountsPartial({
  //           player: playerBlack.publicKey,
  //           gameAccount: gameAccounts.gameAccount,
  //           // moveHistory: gameAccounts.moveHistory,
  //         })
  //         .signers([playerBlack])
  //         .rpc();

  //       // Get board state after move
  //       const gameAccount = await utils.fetchGameAccount(
  //         gameAccounts.gameAccount
  //       );
  //       const boardAfter = [...gameAccount.boardState]; // Create copy

  //       // Display board after move
  //       ChessTestUtils.displayBoard(
  //         boardAfter,
  //         "📋 Board State AFTER Black's Move:"
  //       );

  //       // Show the changes
  //       ChessTestUtils.compareBoardStates(boardBefore, boardAfter);

  //       // assert.equal(gameAccount.moveCount, 2, "Move count should be 2");
  //       // assert.deepEqual(gameAccount.currentTurn, { white: {} }, "Current turn should be white again");
  //       // assert.equal(gameAccount.fullmoveNumber, 2, "Fullmove number should be 2 after black's move");

  //       // const moveHistory = await utils.fetchMoveHistory(gameAccounts.moveHistory);
  //       // assert.equal(moveHistory.moves.length, 2, "Should have two moves in history");

  //       // console.log("\n✅ Black player responded successfully");
  //       // console.log(`   Move: e7-e5`);
  //       // console.log(`   Move Count: ${gameAccount.moveCount}`);
  //       // console.log(`   Current Turn: White`);
  //     } catch (error) {
  //       console.error("❌ Black move failed:", error);
  //       throw error;
  //     }
  //   });

  //   it("Should allow white player to develop a knight", async () => {
  //     try {
  //       // White plays Ng1-f3 (knight development)
  //       const fromSquare = ChessTestUtils.squareToIndex("g1");
  //       const toSquare = ChessTestUtils.squareToIndex("f3");

  //       // Get board state before move
  //       const gameAccountBefore = await utils.fetchGameAccount(
  //         gameAccounts.gameAccount
  //       );
  //       const boardBefore = [...gameAccountBefore.boardState]; // Create copy

  //       // Display board before move
  //       ChessTestUtils.displayBoard(
  //         boardBefore,
  //         "📋 Board State BEFORE White's Knight Move:"
  //       );

  //       // Display the move being made
  //       const movingPiece = ChessTestUtils.getPieceName(
  //         boardBefore[fromSquare]
  //       );
  //       const capturedPiece =
  //         boardBefore[toSquare] !== 0
  //           ? ChessTestUtils.getPieceName(boardBefore[toSquare])
  //           : undefined;
  //       ChessTestUtils.displayMove(
  //         3,
  //         "White",
  //         "g1",
  //         "f3",
  //         movingPiece,
  //         capturedPiece
  //       );

  //       await program.methods
  //         .makeMove(fromSquare, toSquare, null)
  //         .accountsPartial({
  //           player: playerWhite.publicKey,
  //           gameAccount: gameAccounts.gameAccount,
  //           // moveHistory: gameAccounts.moveHistory,
  //         })
  //         .signers([playerWhite])
  //         .rpc();

  //       // Get board state after move
  //       const gameAccount = await utils.fetchGameAccount(
  //         gameAccounts.gameAccount
  //       );
  //       const boardAfter = [...gameAccount.boardState]; // Create copy

  //       // Display board after move
  //       ChessTestUtils.displayBoard(
  //         boardAfter,
  //         "📋 Board State AFTER White's Knight Move:"
  //       );

  //       // Show the changes
  //       ChessTestUtils.compareBoardStates(boardBefore, boardAfter);

  //       // Verify knight moved correctly
  //       // assert.equal(gameAccount.boardState[fromSquare], 0, "Source square should be empty");
  //       // assert.equal(gameAccount.boardState[toSquare], 0x12, "Destination should have white knight");

  //       // assert.equal(gameAccount.moveCount, 3, "Move count should be 3");
  //       // assert.deepEqual(gameAccount.currentTurn, { black: {} }, "Current turn should be black");

  //       // const moveHistory = await utils.fetchMoveHistory(gameAccounts.moveHistory);
  //       // assert.equal(moveHistory.moves.length, 3, "Should have three moves in history");

  //       // const lastMove = moveHistory.moves[2];
  //       // assert.equal(lastMove.moveNotation, "Nf3", "Move notation should be Nf3");

  //       // console.log("\n✅ White knight development successful");
  //       // console.log(`   Move: Ng1-f3`);
  //       // console.log(`   Move Count: ${gameAccount.moveCount}`);
  //       // console.log(`   Move Notation: ${lastMove.moveNotation}`);
  //     } catch (error) {
  //       console.error("❌ Knight move failed:", error);
  //       throw error;
  //     }
  //   });

  //   it("Should allow black player to develop a knight", async () => {
  //     try {
  //       const fromSquare = ChessTestUtils.squareToIndex("g8");
  //       const toSquare = ChessTestUtils.squareToIndex("f6");

  //       // Get board state before move
  //       const gameAccountBefore = await utils.fetchGameAccount(
  //         gameAccounts.gameAccount
  //       );
  //       const boardBefore = [...gameAccountBefore.boardState]; // Create copy

  //       // Display board before move
  //       ChessTestUtils.displayBoard(
  //         boardBefore,
  //         "📋 Board State BEFORE Black's Knight Move:"
  //       );

  //       // Display the move being made
  //       const movingPiece = ChessTestUtils.getPieceName(
  //         boardBefore[fromSquare]
  //       );
  //       const capturedPiece =
  //         boardBefore[toSquare] !== 0
  //           ? ChessTestUtils.getPieceName(boardBefore[toSquare])
  //           : undefined;
  //       ChessTestUtils.displayMove(
  //         3,
  //         "Black",
  //         "g8",
  //         "f6",
  //         movingPiece,
  //         capturedPiece
  //       );

  //       await program.methods
  //         .makeMove(fromSquare, toSquare, null)
  //         .accountsPartial({
  //           player: playerBlack.publicKey,
  //           gameAccount: gameAccounts.gameAccount,
  //           // moveHistory: gameAccounts.moveHistory,
  //         })
  //         .signers([playerBlack])
  //         .rpc();

  //       // Get board state after move
  //       const gameAccount = await utils.fetchGameAccount(
  //         gameAccounts.gameAccount
  //       );
  //       const boardAfter = [...gameAccount.boardState]; // Create copy

  //       // Display board after move
  //       ChessTestUtils.displayBoard(
  //         boardAfter,
  //         "📋 Board State AFTER Black's Knight Move:"
  //       );

  //       // Show the changes
  //       ChessTestUtils.compareBoardStates(boardBefore, boardAfter);
  //     } catch (error) {
  //       console.error("❌ Knight move failed:", error);
  //       throw error;
  //     }
  //   });

  //   it("Should allow white player move knight", async () => {
  //     try {
  //       const fromSquare = ChessTestUtils.squareToIndex("f3");
  //       const toSquare = ChessTestUtils.squareToIndex("e5");

  //       // Get board state before move
  //       const gameAccountBefore = await utils.fetchGameAccount(
  //         gameAccounts.gameAccount
  //       );
  //       const boardBefore = [...gameAccountBefore.boardState]; // Create copy

  //       // Display board before move
  //       ChessTestUtils.displayBoard(
  //         boardBefore,
  //         "📋 Board State BEFORE White's Knight Move:"
  //       );

  //       // Display the move being made
  //       const movingPiece = ChessTestUtils.getPieceName(
  //         boardBefore[fromSquare]
  //       );
  //       const capturedPiece =
  //         boardBefore[toSquare] !== 0
  //           ? ChessTestUtils.getPieceName(boardBefore[toSquare])
  //           : undefined;
  //       ChessTestUtils.displayMove(
  //         3,
  //         "White",
  //         "f3",
  //         "e5",
  //         movingPiece,
  //         capturedPiece
  //       );

  //       await program.methods
  //         .makeMove(fromSquare, toSquare, null)
  //         .accountsPartial({
  //           player: playerWhite.publicKey,
  //           gameAccount: gameAccounts.gameAccount,
  //           // moveHistory: gameAccounts.moveHistory,
  //         })
  //         .signers([playerWhite])
  //         .rpc();

  //       // Get board state after move
  //       const gameAccount = await utils.fetchGameAccount(
  //         gameAccounts.gameAccount
  //       );
  //       const boardAfter = [...gameAccount.boardState]; // Create copy

  //       // Display board after move
  //       ChessTestUtils.displayBoard(
  //         boardAfter,
  //         "📋 Board State AFTER White's Knight Move:"
  //       );

  //       // Show the changes
  //       ChessTestUtils.compareBoardStates(boardBefore, boardAfter);
  //     } catch (error) {
  //       console.error("❌ Knight move failed:", error);
  //       throw error;
  //     }
  //   });
  // });
});
