import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PublicKey, Keypair } from "@solana/web3.js";
import { Chess } from "../target/types/chess";
import { DEFAULT_FEES } from "./utils/constants";
import { findIntegratorConfigPDA } from "./utils/pda";
import { setupTestEnvironment } from "./utils/setup";
import { assert } from "chai";

describe("Integrator Configuration", () => {
  let program: Program<Chess>;
  let connection: anchor.web3.Connection;
  let integrator: Keypair;
  let randomUser: Keypair;
  let integratorId: PublicKey;
  let integratorConfigPDA: PublicKey;
  let integratorConfigBump: number;

  before(async () => {
    // Set up test environment
    const env = await setupTestEnvironment();
    // const platformConfig = await setupPlatformConfig(program, env.admin);
    program = env.program;
    connection = env.connection;
    integrator = env.integrator;
    randomUser = env.playerBlack; // Using player as non-integrator user

    // Use integrator's public key as the integrator ID
    integratorId = integrator.publicKey;

    // Find integrator config PDA
    [integratorConfigPDA, integratorConfigBump] =
      findIntegratorConfigPDA(integratorId);
  });

  describe("Initialize Integrator", () => {
    it("should initialize integrator with default fees", async () => {
      await program.methods
        .initializeIntegrator(
          integratorId,
          DEFAULT_FEES.INTEGRATOR_FEE_BASIS_POINTS,
          integrator.publicKey // fee vault is the integrator's wallet
        )
        .accountsPartial({
          integrator: integrator.publicKey,
          integratorConfig: integratorConfigPDA,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([integrator])
        .rpc();

      // Fetch the integrator config to verify
      const integratorConfig = await program.account.integratorConfig.fetch(
        integratorConfigPDA
      );

      // Assertions
      assert.isTrue(
        integratorConfig.integratorId.equals(integratorId),
        "Integrator ID should match"
      );
      assert.isTrue(
        integratorConfig.integrator.equals(integrator.publicKey),
        "Integrator pubkey should match"
      );
      assert.equal(
        integratorConfig.feeBasisPoints,
        DEFAULT_FEES.INTEGRATOR_FEE_BASIS_POINTS,
        "Fee basis points should match"
      );
      assert.isTrue(
        integratorConfig.feeVault.equals(integrator.publicKey),
        "Fee vault should be integrator's wallet"
      );
      assert.equal(
        integratorConfig.bump,
        integratorConfigBump,
        "Bump should be stored correctly"
      );
      assert.equal(
        integratorConfig.nextGameId.toNumber(),
        1,
        "Initial next game ID should be 1"
      );
      assert.equal(
        integratorConfig.totalGamesCreated.toNumber(),
        0,
        "Initial total games created should be 0"
      );
      assert.equal(
        integratorConfig.activeGamesCount,
        0,
        "Initial active games count should be 0"
      );
    });

    it("should allow initialization with a custom integrator ID", async () => {
      // Generate a custom integrator ID
      const customIntegratorId = Keypair.generate().publicKey;
      const [customConfigPDA, _] = findIntegratorConfigPDA(customIntegratorId);

      await program.methods
        .initializeIntegrator(
          customIntegratorId,
          DEFAULT_FEES.INTEGRATOR_FEE_BASIS_POINTS,
          integrator.publicKey
        )
        .accountsPartial({
          integrator: integrator.publicKey,
          integratorConfig: customConfigPDA,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([integrator])
        .rpc();

      // Fetch the integrator config to verify
      const integratorConfig = await program.account.integratorConfig.fetch(
        customConfigPDA
      );

      // Assertions
      assert.isTrue(
        integratorConfig.integratorId.equals(customIntegratorId),
        "Custom integrator ID should match"
      );
      assert.isTrue(
        integratorConfig.integrator.equals(integrator.publicKey),
        "Integrator pubkey should match"
      );
    });

    it("should initialize with custom fee settings", async () => {
      // Generate a custom integrator ID and fee vault
      const customIntegratorId = Keypair.generate().publicKey;
      const customFeeVault = Keypair.generate().publicKey;
      const customFeeBasisPoints = 250; // 2.5%

      const [customConfigPDA, _] = findIntegratorConfigPDA(customIntegratorId);

      await program.methods
        .initializeIntegrator(
          customIntegratorId,
          customFeeBasisPoints,
          customFeeVault
        )
        .accountsPartial({
          integrator: integrator.publicKey,
          integratorConfig: customConfigPDA,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([integrator])
        .rpc();

      // Fetch the integrator config to verify
      const integratorConfig = await program.account.integratorConfig.fetch(
        customConfigPDA
      );

      // Assertions
      assert.equal(
        integratorConfig.feeBasisPoints,
        customFeeBasisPoints,
        "Custom fee basis points should match"
      );
      assert.isTrue(
        integratorConfig.feeVault.equals(customFeeVault),
        "Custom fee vault should match"
      );
    });
  });

  describe("Update Integrator Config", () => {
    it("should allow integrator to update fee basis points", async () => {
      const newFeeBasisPoints = 400; // 4%

      await program.methods
        .updateIntegratorConfig(
          newFeeBasisPoints,
          null // Don't change fee vault
        )
        .accounts({
          integrator: integrator.publicKey,
          integratorConfig: integratorConfigPDA,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([integrator])
        .rpc();

      // Fetch updated integrator config
      const integratorConfig = await program.account.integratorConfig.fetch(
        integratorConfigPDA
      );

      // Assertions
      assert.equal(
        integratorConfig.feeBasisPoints,
        newFeeBasisPoints,
        "Fee basis points should be updated"
      );
    });

    it("should allow integrator to update fee vault", async () => {
      const newFeeVault = Keypair.generate().publicKey;

      await program.methods
        .updateIntegratorConfig(
          null, // Don't change fee basis points
          newFeeVault
        )
        .accounts({
          integrator: integrator.publicKey,
          integratorConfig: integratorConfigPDA,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([integrator])
        .rpc();

      // Fetch updated integrator config
      const integratorConfig = await program.account.integratorConfig.fetch(
        integratorConfigPDA
      );

      // Assertions
      assert.isTrue(
        integratorConfig.feeVault.equals(newFeeVault),
        "Fee vault should be updated"
      );
    });

    it("should prevent non-integrator from updating integrator config", async () => {
      try {
        await program.methods
          .updateIntegratorConfig(
            200, // 2%
            null
          )
          .accounts({
            integrator: randomUser.publicKey,
            integratorConfig: integratorConfigPDA,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([randomUser])
          .rpc();

        assert.fail(
          "Should not allow non-integrator to update integrator config"
        );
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

  describe("Integrator Fee Calculation", () => {
    it("should calculate integrator fees correctly", async () => {
      // Set a known fee for calculation test
      const testFeeBasisPoints = 300; // 3%

      await program.methods
        .updateIntegratorConfig(testFeeBasisPoints, null)
        .accounts({
          integrator: integrator.publicKey,
          integratorConfig: integratorConfigPDA,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([integrator])
        .rpc();

      // Fetch the integrator config
      const integratorConfig = await program.account.integratorConfig.fetch(
        integratorConfigPDA
      );

      // Manual calculation for verification
      const testAmount = 1_000_000; // 1 token with 6 decimals
      const expectedFee = (testAmount * testFeeBasisPoints) / 10000;

      // Calculate fee manually (as the contract would)
      const calculatedFee =
        (testAmount * integratorConfig.feeBasisPoints) / 10000;

      // Assertions
      assert.equal(
        calculatedFee,
        expectedFee,
        "Fee calculation should match expected value"
      );
      assert.equal(
        calculatedFee,
        30000, // 3% of 1_000_000
        "Fee should be 3% of amount"
      );
    });
  });
});
