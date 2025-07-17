import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PublicKey, Keypair } from "@solana/web3.js";
import { Chess } from "../target/types/chess";
import { DEFAULT_FEES } from "./utils/constants";
import { findIntegratorConfigPDA, findPlatformConfigPDA } from "./utils/pda";

describe("Init devnet", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.chess as Program<Chess>;

  const integratorId = Keypair.generate().publicKey;
  let platformConfigPDA: PublicKey;
  let integratorConfigPDA: PublicKey;

  before(async () => {
    [platformConfigPDA] = findPlatformConfigPDA();
    [integratorConfigPDA] = findIntegratorConfigPDA(integratorId);

    console.log("Platform Config PDA:", platformConfigPDA.toBase58());
    console.log("IntegratorId", integratorId.toBase58());
    console.log("integratorConfigPDA", integratorConfigPDA.toBase58());
  });

  it("should allow admin to create platform config", async () => {
    // Create platform configuration with default fee settings
    await program.methods
      .createPlatformConfig(
        DEFAULT_FEES.PLATFORM_FEE_BASIS_POINTS,
        provider.wallet.publicKey
      )
      .accountsPartial({
        admin: provider.wallet.publicKey,
        config: platformConfigPDA,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();

    await new Promise((resolve) => setTimeout(resolve, 1000));

    // init integrator
    await program.methods
      .initializeIntegrator(
        integratorId,
        DEFAULT_FEES.INTEGRATOR_FEE_BASIS_POINTS,
        provider.wallet.publicKey
      )
      .accountsPartial({
        integrator: provider.wallet.publicKey,
        integratorConfig: integratorConfigPDA,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();
  });
});
