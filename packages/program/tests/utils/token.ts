import * as anchor from "@coral-xyz/anchor";
import {
  PublicKey,
  Keypair,
  Connection,
  SystemProgram,
  Transaction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import {
  MINT_SIZE,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  createInitializeMint2Instruction,
  getAssociatedTokenAddressSync,
  getMinimumBalanceForRentExemptMint,
  getMint,
  createMint,
  createAccount,
  mintTo,
  createMintToInstruction,
  createAssociatedTokenAccountInstruction,
  ASSOCIATED_TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { TEST } from "./constants";

// /**
//  * Create a new token mint
//  * @param connection Solana connection
//  * @param payer Payer for the transaction
//  * @param mintAuthority Authority that can mint tokens
//  * @param freezeAuthority Authority that can freeze token accounts (optional)
//  * @param decimals Number of decimals for the mint
//  * @returns The new mint keypair
//  */
// // export async function createMint(
// //   connection: Connection,
// //   payer: Keypair,
// //   mintAuthority: PublicKey,
// //   freezeAuthority: PublicKey | null = null,
// //   decimals: number = TEST.DEFAULT_MINT_DECIMALS
// // ): Promise<Keypair> {
// //   const tokenMint = Keypair.generate();
// //   const lamports = await getMinimumBalanceForRentExemptMint(connection);

// //   const transaction = new Transaction().add(
// //     SystemProgram.createAccount({
// //       fromPubkey: payer.publicKey,
// //       newAccountPubkey: tokenMint.publicKey,
// //       space: MINT_SIZE,
// //       lamports,
// //       programId: TOKEN_PROGRAM_ID,
// //     }),
// //     createInitializeMint2Instruction(
// //       tokenMint.publicKey,
// //       decimals,
// //       mintAuthority,
// //       freezeAuthority,
// //       TOKEN_PROGRAM_ID
// //     )
// //   );

// //   await sendAndConfirmTransaction(connection, transaction, [payer, tokenMint], {
// //     commitment: "confirmed",
// //   });

// //   return tokenMint;
// // }

// /**
//  * Create an associated token account for a wallet
//  * @param connection Solana connection
//  * @param payer Payer for the transaction
//  * @param mint Token mint
//  * @param owner Owner of the token account
//  * @returns The token account public key
//  */
// // export async function createTokenAccount(
// //   connection: Connection,
// //   payer: Keypair,
// //   mint: PublicKey,
// //   owner: PublicKey
// // ): Promise<PublicKey> {
// //   const tokenAccount = getAssociatedTokenAddressSync(
// //     mint,
// //     owner,
// //     false,
// //     TOKEN_PROGRAM_ID,
// //     ASSOCIATED_TOKEN_PROGRAM_ID
// //   );

// //   const transaction = new Transaction().add(
// //     createAssociatedTokenAccountIdempotentInstruction(
// //       payer.publicKey,
// //       tokenAccount,
// //       owner,
// //       mint,
// //       TOKEN_PROGRAM_ID,
// //       ASSOCIATED_TOKEN_PROGRAM_ID
// //     )
// //   );

// //   await sendAndConfirmTransaction(connection, transaction, [payer], {
// //     commitment: "confirmed",
// //   });

// //   return tokenAccount;
// // }

/**
 * Mint tokens to a token account
 * @param connection Solana connection
 * @param payer Payer for the transaction
 * @param mint Token mint
 * @param destination Destination token account
 * @param authority Mint authority
 * @param amount Amount to mint
 */
// export async function mintTokens(
//   connection: Connection,
//   payer: Keypair,
//   mint: PublicKey,
//   destination: PublicKey,
//   authority: Keypair,
//   amount: number | bigint
// ): Promise<void> {
//   const transaction = new Transaction().add(
//     createMintToInstruction(
//       mint,
//       destination,
//       authority.publicKey,
//       amount,
//       [],
//       TOKEN_PROGRAM_ID
//     )
//   );

//   await sendAndConfirmTransaction(connection, transaction, [payer, authority], {
//     commitment: "confirmed",
//   });
// }

/**
 * Setup a token mint and token accounts for testing
 * @param connection Solana connection
 * @param payer Payer for all transactions
 * @param wallets Wallets to create token accounts for
 * @param initialMintAmount Amount to mint to each wallet
 * @returns Object containing mint and token accounts
 */
export async function setupTokens(
  connection: Connection,
  payer: Keypair,
  wallets: Keypair[],
  initialMintAmount: number | bigint = BigInt(1_000_000_000)
): Promise<{
  mint: Keypair;
  tokenAccounts: Map<string, PublicKey>;
}> {
  const mint = Keypair.generate();

  await createMint(
    connection,
    payer,
    payer.publicKey,
    payer.publicKey,
    TEST.DEFAULT_MINT_DECIMALS,
    mint
  );

  const tokenAccounts = new Map<string, PublicKey>();

  for (const wallet of wallets) {
    const tokenAccount = await createAccount(
      connection,
      payer,
      mint.publicKey,
      wallet.publicKey
    );

    await mintTo(
      connection,
      payer,
      mint.publicKey,
      tokenAccount,
      payer,
      initialMintAmount
    );

    tokenAccounts.set(wallet.publicKey.toBase58(), tokenAccount);
  }

  return { mint, tokenAccounts };
}
