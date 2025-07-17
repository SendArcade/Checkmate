// import * as anchor from "@coral-xyz/anchor";
// import { Program } from "@coral-xyz/anchor";
// import { PublicKey, Keypair, Connection } from "@solana/web3.js";
// import {
//   ASSOCIATED_TOKEN_PROGRAM_ID,
//   getAssociatedTokenAddressSync,
//   TOKEN_PROGRAM_ID,
// } from "@solana/spl-token";
// import BN from "bn.js";
// import { Chess } from "../../target/types/chess";
// import { DEFAULT_FEES, TEST } from "./constants";
// import { findIntegratorConfigPDA, findPlatformConfigPDA } from "./pda";

// /**
//  * Setup platform configuration for testing
//  * @param program Anchor program instance
//  * @param admin Admin keypair
//  * @param feeBasisPoints Platform fee in basis points (optional)
//  * @param feeVault Wallet to receive platform fees (optional)
//  * @returns The platform config public key
//  */
// export async function setupPlatformConfig(
//   program: Program<Chess>,
//   admin: Keypair,
//   feeBasisPoints: number = DEFAULT_FEES.PLATFORM_FEE_BASIS_POINTS,
//   feeVault?: PublicKey
// ): Promise<PublicKey> {
//   const [platformConfigPDA, _] = findPlatformConfigPDA();

//   const actualFeeVault = feeVault || admin.publicKey;

//   await program.methods
//     .createPlatformConfig(feeBasisPoints, actualFeeVault)
//     .accountsPartial({
//       admin: admin.publicKey,
//       config: platformConfigPDA,
//       systemProgram: anchor.web3.SystemProgram.programId,
//     })
//     .signers([admin])
//     .rpc();

//   return platformConfigPDA;
// }

// /**
//  * Setup integrator for testing
//  * @param program Anchor program instance
//  * @param integrator Integrator keypair
//  * @param integratorId Unique identifier for the integrator (optional)
//  * @param feeBasisPoints Integrator fee in basis points (optional)
//  * @param feeVault Wallet to receive integrator fees (optional)
//  * @returns The integrator config public key
//  */
// export async function setupIntegrator(
//   program: Program<Chess>,
//   integrator: Keypair,
//   integratorId?: PublicKey,
//   feeBasisPoints: number = DEFAULT_FEES.INTEGRATOR_FEE_BASIS_POINTS,
//   feeVault?: PublicKey
// ): Promise<PublicKey> {
//   const actualIntegratorId = integratorId || integrator.publicKey;
//   const actualFeeVault = feeVault || integrator.publicKey;

//   const [integratorConfigPDA, _] = findIntegratorConfigPDA(actualIntegratorId);

//   await program.methods
//     .initializeIntegrator(actualIntegratorId, feeBasisPoints, actualFeeVault)
//     .accountsPartial({
//       integrator: integrator.publicKey,
//       integratorConfig: integratorConfigPDA,
//       systemProgram: anchor.web3.SystemProgram.programId,
//     })
//     .signers([integrator])
//     .rpc();

//   return integratorConfigPDA;
// }

// /**
//  * Create a game for testing
//  * @param program Anchor program instance
//  * @param creator Game creator keypair
//  * @param params Game creation parameters
//  * @returns Object containing game account and relevant PDAs
//  */
// export async function createGame(
//   program: Program<Chess>,
//   creator: Keypair,
//   params: {
//     integratorId: PublicKey;
//     integratorConfig: PublicKey;
//     tokenMint: PublicKey;
//     entryFee?: BN;
//     timeControl?: {
//       initialTime: number;
//       increment: number;
//       moveTimeLimit?: number;
//     } | null;
//     ratedGame?: boolean;
//     allowDrawOffers?: boolean;
//   }
// ): Promise<{
//   gameAccount: PublicKey;
//   tokenVault: PublicKey;
//   moveHistory: PublicKey;
//   gameId: BN;
// }> {
//   // Get next game ID from integrator config
//   const integratorConfig = await program.account.integratorConfig.fetch(
//     params.integratorConfig
//   );
//   const gameId = new BN(integratorConfig.nextGameId.toString());

//   // Find PDAs
//   const [gameAccount, _gameBump] = anchor.web3.PublicKey.findProgramAddressSync(
//     [
//       Buffer.from("chess_game"),
//       params.integratorId.toBuffer(),
//       gameId.toArrayLike(Buffer, "le", 8),
//     ],
//     program.programId
//   );

//   const [gameAuthority, _authBump] =
//     anchor.web3.PublicKey.findProgramAddressSync(
//       [Buffer.from("game_authority")],
//       program.programId
//     );

//   const [tokenVault, _vaultBump] = anchor.web3.PublicKey.findProgramAddressSync(
//     [
//       Buffer.from("token_vault"),
//       params.tokenMint.toBuffer(),
//       gameAccount.toBuffer(),
//     ],
//     program.programId
//   );

//   const [moveHistory, _historyBump] =
//     anchor.web3.PublicKey.findProgramAddressSync(
//       [Buffer.from("move_history"), gameAccount.toBuffer()],
//       program.programId
//     );

//   // Get creator's token account
//   const creatorTokenAccount = getAssociatedTokenAddressSync(
//     params.tokenMint,
//     creator.publicKey
//   );

//   // Default parameters
//   const entryFee = params.entryFee || TEST.DEFAULT_ENTRY_FEE;
//   const timeControl = params.timeControl || null;
//   const ratedGame = params.ratedGame !== undefined ? params.ratedGame : false;
//   const allowDrawOffers =
//     params.allowDrawOffers !== undefined ? params.allowDrawOffers : true;

//   // Create the game
//   await program.methods
//     .createGame(entryFee, timeControl, ratedGame, allowDrawOffers)
//     .accountsPartial({
//       creator: creator.publicKey,
//       integratorConfig: params.integratorConfig,
//       gameAuthority,
//       gameAccount,
//       tokenMint: params.tokenMint,
//       creatorTokenAccount,
//       tokenVault,
//       moveHistory,
//       tokenProgram: TOKEN_PROGRAM_ID,
//       associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
//       systemProgram: anchor.web3.SystemProgram.programId,
//     })
//     .signers([creator])
//     .rpc();

//   return {
//     gameAccount,
//     tokenVault,
//     moveHistory,
//     gameId,
//   };
// }

// /**
//  * Join a game for testing
//  * @param program Anchor program instance
//  * @param joiner Player joining the game
//  * @param params Game joining parameters
//  */
// export async function joinGame(
//   program: Program<Chess>,
//   joiner: Keypair,
//   params: {
//     integratorConfig: PublicKey;
//     gameAccount: PublicKey;
//     tokenMint: PublicKey;
//     tokenVault: PublicKey;
//     moveHistory: PublicKey;
//   }
// ): Promise<void> {
//   // Find game authority PDA
//   const [gameAuthority, _] = anchor.web3.PublicKey.findProgramAddressSync(
//     [Buffer.from("game_authority")],
//     program.programId
//   );

//   // Get joiner's token account
//   const playerTokenAccount = getAssociatedTokenAddressSync(
//     params.tokenMint,
//     joiner.publicKey
//   );

//   // Join the game
//   await program.methods
//     .joinGame()
//     .accountsPartial({
//       joiner: joiner.publicKey,
//       integratorConfig: params.integratorConfig,
//       gameAuthority,
//       gameAccount: params.gameAccount,
//       tokenMint: params.tokenMint,
//       tokenVault: params.tokenVault,
//       playerTokenAccount,
//       moveHistory: params.moveHistory,
//       tokenProgram: TOKEN_PROGRAM_ID,
//       systemProgram: anchor.web3.SystemProgram.programId,
//     })
//     .signers([joiner])
//     .rpc();
// }

// /**
//  * Setup a complete game with two players for testing
//  * @param program Anchor program instance
//  * @param creator White player
//  * @param joiner Black player
//  * @param params Game setup parameters
//  * @returns Object containing game account and related PDAs
//  */
// export async function setupCompleteGame(
//   program: Program<Chess>,
//   creator: Keypair,
//   joiner: Keypair,
//   params: {
//     integratorId: PublicKey;
//     integratorConfig: PublicKey;
//     tokenMint: PublicKey;
//     entryFee?: BN;
//     timeControl?: {
//       initialTime: number;
//       increment: number;
//       moveTimeLimit?: number;
//     } | null;
//     ratedGame?: boolean;
//     allowDrawOffers?: boolean;
//   }
// ): Promise<{
//   gameAccount: PublicKey;
//   tokenVault: PublicKey;
//   moveHistory: PublicKey;
//   gameId: BN;
// }> {
//   // Create the game
//   const gameData = await createGame(program, creator, params);

//   // Join the game
//   await joinGame(program, joiner, {
//     integratorConfig: params.integratorConfig,
//     gameAccount: gameData.gameAccount,
//     tokenMint: params.tokenMint,
//     tokenVault: gameData.tokenVault,
//     moveHistory: gameData.moveHistory,
//   });

//   return gameData;
// }
