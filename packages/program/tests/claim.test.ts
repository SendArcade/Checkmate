import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PublicKey, TokenAmount } from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  getAssociatedTokenAddressSync,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { Chess } from "../target/types/chess";
import { findGameAuthorityPDA } from "./utils/pda";
import {
  createGameAndFinishForTest,
  createGameForTest,
  setupTestEnvironmentWithConfig,
} from "./utils/setup";
import { assert } from "chai";

describe("Claim Winnings", () => {
  let program: Program<Chess>;
  let connection: anchor.web3.Connection;
  let env: Awaited<ReturnType<typeof setupTestEnvironmentWithConfig>>;
  let playerWhiteTokenAccount: PublicKey;
  let initialPlayerBalance: TokenAmount;
  let playerBlackTokenAccount: PublicKey;

  before(async () => {
    env = await setupTestEnvironmentWithConfig();
    program = env.program;
    connection = env.connection;
    playerWhiteTokenAccount = env.tokenAccounts.get(
      env.playerWhite.publicKey.toBase58()
    )!;

    initialPlayerBalance = (
      await connection.getTokenAccountBalance(playerWhiteTokenAccount)
    ).value;

    playerBlackTokenAccount = env.tokenAccounts.get(
      env.playerBlack.publicKey.toBase58()
    )!;
  });

  describe("Pre-conditions and Validation", () => {
    it("should reject claiming when game is WaitingForPlayer", async () => {
      const [gameAuthorityPDA] = findGameAuthorityPDA();
      const gameData = await createGameForTest(env, undefined, true);

      const platformConfig = await program.account.platformConfig.fetch(
        env.platformConfig
      );

      const platformTokenAccount = getAssociatedTokenAddressSync(
        env.mint.publicKey,
        platformConfig.feeVault
      );

      const integratorConfig = await program.account.integratorConfig.fetch(
        env.integratorConfig
      );

      const integratorTokenAccount = getAssociatedTokenAddressSync(
        env.mint.publicKey,
        integratorConfig.feeVault
      );

      try {
        await program.methods
          .claimWinnings()
          .accountsPartial({
            claimer: env.playerWhite.publicKey,
            platformConfig: env.platformConfig,
            platformTokenAccount,
            integratorConfig: env.integratorConfig,
            integratorTokenAccount,
            gameAuthority: gameAuthorityPDA,
            tokenMint: env.mint.publicKey,
            tokenVault: gameData.tokenVault,
            playerTokenAccount: playerWhiteTokenAccount,
            gameAccount: gameData.gameAccount,
            associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([env.playerWhite])
          .rpc();

        assert.fail("Expected ChessError::GameNotFinished");
      } catch (error) {
        assert.include(error.message, "GameNotFinished");
      }
    });

    it("should reject claiming when game is InProgress", async () => {
      const [gameAuthorityPDA] = findGameAuthorityPDA();
      const gameData = await createGameForTest(env);

      const platformConfig = await program.account.platformConfig.fetch(
        env.platformConfig
      );

      const platformTokenAccount = getAssociatedTokenAddressSync(
        env.mint.publicKey,
        platformConfig.feeVault
      );

      const integratorConfig = await program.account.integratorConfig.fetch(
        env.integratorConfig
      );

      const integratorTokenAccount = getAssociatedTokenAddressSync(
        env.mint.publicKey,
        integratorConfig.feeVault
      );

      try {
        await program.methods
          .claimWinnings()
          .accountsPartial({
            claimer: env.playerWhite.publicKey,
            platformConfig: env.platformConfig,
            platformTokenAccount,
            integratorConfig: env.integratorConfig,
            integratorTokenAccount,
            gameAuthority: gameAuthorityPDA,
            tokenMint: env.mint.publicKey,
            tokenVault: gameData.tokenVault,
            playerTokenAccount: playerWhiteTokenAccount,
            gameAccount: gameData.gameAccount,
            associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .signers([env.playerWhite])
          .rpc();

        assert.fail("Expected ChessError::GameNotFinished");
      } catch (error) {
        assert.include(error.message, "GameNotFinished");
      }
    });

    it("should allow claiming when game is Finished", async () => {
      const [gameAuthorityPDA] = findGameAuthorityPDA();
      const gameData = await createGameAndFinishForTest(env);

      const platformConfig = await program.account.platformConfig.fetch(
        env.platformConfig
      );

      const platformTokenAccount = getAssociatedTokenAddressSync(
        env.mint.publicKey,
        platformConfig.feeVault
      );

      const integratorConfig = await program.account.integratorConfig.fetch(
        env.integratorConfig
      );

      const integratorTokenAccount = getAssociatedTokenAddressSync(
        env.mint.publicKey,
        integratorConfig.feeVault
      );

      await program.methods
        .claimWinnings()
        .accountsPartial({
          claimer: env.playerWhite.publicKey,
          platformConfig: env.platformConfig,
          platformTokenAccount,
          integratorConfig: env.integratorConfig,
          integratorTokenAccount,
          gameAuthority: gameAuthorityPDA,
          tokenMint: env.mint.publicKey,
          tokenVault: gameData.tokenVault,
          playerTokenAccount: playerWhiteTokenAccount,
          gameAccount: gameData.gameAccount,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([env.playerWhite])
        .rpc();

      const gameAccount = await program.account.gameAccount.fetch(
        gameData.gameAccount
      );

      assert.isTrue(gameAccount.whiteClaimed);
      //   assert.isTrue(gameAccount.whiteClaimedAmount.gt(new BN(0)));
    });
  });
});
