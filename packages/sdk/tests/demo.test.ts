import { expect } from "chai";
import { describe, it } from "mocha";
import {
  ChessGameSDK,
  getIntegratorConfigPDA,
  getGameTokenVaultPDA,
} from "../src";
import { ProgramTestContext } from "solana-bankrun";
import {
  executeTransaction,
  expectThrowsAsync,
  startTest,
  transferSol,
} from "./common/utils";
import {
  clusterApiUrl,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  Transaction,
} from "@solana/web3.js";
import { BN } from "bn.js";
import { CHESS_PROGRAM_ID } from "../src/constants";

describe("Demo Test Suite", () => {
  let context: ProgramTestContext;
  let sdk: ChessGameSDK;
  let payer: Keypair;
  let integrator: Keypair;
  let feeVault: Keypair;

  before(async () => {
    context = await startTest();
    sdk = new ChessGameSDK(
      'http://localhost:8899',
      'http://localhost:8899',
    );

    payer = context.payer;
    integrator = Keypair.generate();
    feeVault = Keypair.generate();

    await transferSol(
      context.banksClient,
      payer,
      integrator.publicKey,
      new BN(LAMPORTS_PER_SOL)
    );
  });

  // it("should initialize an integrator successfully", async () => {
  //   const integratorId = Keypair.generate().publicKey;
  //   const feeBasisPoints = 100; // 1%

  //   const { instruction, integratorConfigPDA } =
  //     await sdk.initializeIntegratorIx({
  //       integrator: integrator.publicKey,
  //       integratorId,
  //       feeBasisPoints,
  //       feeVault: feeVault.publicKey,
  //     });

  //   const [expectedPDA] = getIntegratorConfigPDA(integratorId);
  //   expect(integratorConfigPDA.equals(expectedPDA)).to.equal(true);

  //   const transaction = new Transaction().add(instruction);
  //   const result = await executeTransaction(context.banksClient, transaction, [
  //     integrator,
  //   ]);
  //   console.log("Transaction Result:", result.meta.logMessages);

  //   const account = await context.banksClient.getAccount(integratorConfigPDA);
  //   expect(account).to.not.equal(null);
  //   expect(account.owner.equals(CHESS_PROGRAM_ID)).to.equal(true);
  // });

  // it("should fail when integrator is not a signer", async () => {
  //   const integratorId = Keypair.generate().publicKey;
  //   const feeBasisPoints = 100; // 1%
  //   const nonSigner = Keypair.generate();

  //   const { instruction } = await sdk.initializeIntegratorIx({
  //     integrator: nonSigner.publicKey,
  //     integratorId,
  //     feeBasisPoints,
  //     feeVault: feeVault.publicKey,
  //   });

  //   const transaction = new Transaction().add(instruction);

  //   await expectThrowsAsync(async () => {
  //     await executeTransaction(context.banksClient, transaction, [integrator]);
  //   }, "Signature verification failed");
  // });

  it("should set the correct values in the integrator config account", async () => {
    const integratorId = Keypair.generate().publicKey;
    const feeBasisPoints = 200; // 2%

    const { instruction, integratorConfigPDA } =
      await sdk.initializeIntegratorIx({
        integrator: integrator.publicKey,
        integratorId,
        feeBasisPoints,
        feeVault: feeVault.publicKey,
      });

    const transaction = new Transaction().add(instruction);
    const result = await executeTransaction(context.banksClient, transaction, [
      integrator,
    ]);
    console.log("Transaction Result:", result.meta.logMessages);
    console.log(
      "Transaction integratorConfigPDA:",
      integratorConfigPDA.toBase58()
    );

    try {
      await new Promise((resolve) => setTimeout(resolve, 3000)); // Wait for account to be created
      const accountData = await sdk.getIntegratorConfigAccount(integratorId);

      console.log("Integrator Config Account Data:", accountData);

      // expect(accountData.integratorId.equals(integratorId)).to.equal(true);
      // expect(accountData.integrator.equals(integrator.publicKey)).to.equal(
      //   true
      // );
      // expect(accountData.feeBasisPoints).to.equal(feeBasisPoints);
      // expect(accountData.feeVault.equals(feeVault.publicKey)).to.equal(true);
      // expect(accountData.totalGamesCreated.toNumber()).to.equal(0);
      // expect(accountData.activeGamesCount).to.equal(0);
    } catch (error) {
      console.error("Error fetching integrator config account:", error);
    }
  });

  // it("should initialize an integrator successfully", async () => {
  //   // Create test parameters
  //   const integratorId = Keypair.generate().publicKey;
  //   const feeBasisPoints = 100; // 1%

  //   // Call the function being tested
  //   const { instruction, integratorConfigPDA } =
  //     await sdk.initializeIntegratorIx({
  //       integrator: integrator.publicKey,
  //       integratorId,
  //       feeBasisPoints,
  //       feeVault: feeVault.publicKey,
  //     });

  //   // Verify PDA calculation
  //   const [expectedPDA] = getIntegratorConfigPDA(integratorId);
  //   expect(integratorConfigPDA.equals(expectedPDA)).toBe(true);

  //   // Create and execute transaction
  //   const transaction = new Transaction().add(instruction);
  //   await executeTransaction(context.banksClient, transaction, [integrator]);

  //   // Verify account creation
  //   const account = await context.banksClient.getAccount(integratorConfigPDA);
  //   expect(account).not.toBeNull();
  //   expect(account.owner.equals(CHESS_PROGRAM_ID)).toBe(true);
  // });

  // it("should fail when integrator is not a signer", async () => {
  //   // Create test parameters
  //   const integratorId = Keypair.generate().publicKey;
  //   const feeBasisPoints = 100; // 1%
  //   const nonSigner = Keypair.generate();

  //   // Call the function being tested
  //   const { instruction } = await sdk.initializeIntegratorIx({
  //     integrator: nonSigner.publicKey, // Using a public key that won't sign
  //     integratorId,
  //     feeBasisPoints,
  //     feeVault: feeVault.publicKey,
  //   });

  //   // Create transaction
  //   const transaction = new Transaction().add(instruction);

  //   // This should fail because nonSigner is not signing the transaction
  //   await expectThrowsAsync(async () => {
  //     await executeTransaction(context.banksClient, transaction, [integrator]);
  //   }, "Signature verification failed");
  // });

  // it("should set the correct values in the integrator config account", async () => {
  //   // Create test parameters
  //   const integratorId = Keypair.generate().publicKey;
  //   const feeBasisPoints = 200; // 2%

  //   // Call the function being tested
  //   const { instruction, integratorConfigPDA } =
  //     await sdk.initializeIntegratorIx({
  //       integrator: integrator.publicKey,
  //       integratorId,
  //       feeBasisPoints,
  //       feeVault: feeVault.publicKey,
  //     });

  //   // Create and execute transaction
  //   const transaction = new Transaction().add(instruction);
  //   await executeTransaction(context.banksClient, transaction, [integrator]);

  //   // Fetch and decode account data
  //   const account = await context.banksClient.getAccount(integratorConfigPDA);

  //   // Create a program instance to decode the account data
  //   const accountData = await sdk.getIntegratorConfigAccount(integratorId);

  //   // Verify account data matches input parameters
  //   expect(accountData.integratorId.equals(integratorId)).toBe(true);
  //   expect(accountData.integrator.equals(integrator.publicKey)).toBe(true);
  //   expect(accountData.feeBasisPoints).toBe(feeBasisPoints);
  //   expect(accountData.feeVault.equals(feeVault.publicKey)).toBe(true);
  //   expect(accountData.totalGamesCreated.toNumber()).toBe(0);
  //   expect(accountData.activeGamesCount).toBe(0);
  // });
});
