// import * as anchor from "@coral-xyz/anchor";
// import { Program } from "@coral-xyz/anchor";
// import { PublicKey, Keypair, Connection } from "@solana/web3.js";
// import { getAssociatedTokenAddressSync } from "@solana/spl-token";
// import { Chess } from "../../target/types/chess";
// import { PieceType } from "./constants";
// import { findGameAuthorityPDA } from "./pda";

// /**
//  * Make a move on the chess board
//  * @param program Anchor program instance
//  * @param player Player making the move
//  * @param params Move parameters
//  */
// export async function makeMove(
//   program: Program<Chess>,
//   player: Keypair,
//   params: {
//     gameAccount: PublicKey;
//     moveHistory: PublicKey;
//     fromSquare: number;
//     toSquare: number;
//     promotionPiece?: PieceType;
//   }
// ): Promise<void> {
//   await program.methods
//     .makeMove(params.fromSquare, params.toSquare, params.promotionPiece || null)
//     .accounts({
//       player: player.publicKey,
//       gameAccount: params.gameAccount,
//       moveHistory: params.moveHistory,
//     })
//     .signers([player])
//     .rpc();
// }

// /**
//  * Forfeit a game
//  * @param program Anchor program instance
//  * @param player Player forfeiting
//  * @param gameAccount Game account
//  */
// export async function forfeitGame(
//   program: Program<Chess>,
//   player: Keypair,
//   gameAccount: PublicKey
// ): Promise<void> {
//   await program.methods
//     .forfeitGame()
//     .accounts({
//       player: player.publicKey,
//       gameAccount,
//     })
//     .signers([player])
//     .rpc();
// }

// /**
//  * Offer a draw
//  * @param program Anchor program instance
//  * @param player Player offering the draw
//  * @param gameAccount Game account
//  */
// export async function offerDraw(
//   program: Program<Chess>,
//   player: Keypair,
//   gameAccount: PublicKey
// ): Promise<void> {
//   await program.methods
//     .offerDraw()
//     .accounts({
//       player: player.publicKey,
//       gameAccount,
//     })
//     .signers([player])
//     .rpc();
// }

// /**
//  * Accept a draw offer
//  * @param program Anchor program instance
//  * @param player Player accepting the draw
//  * @param gameAccount Game account
//  */
// export async function acceptDraw(
//   program: Program<Chess>,
//   player: Keypair,
//   gameAccount: PublicKey
// ): Promise<void> {
//   await program.methods
//     .acceptDraw()
//     .accounts({
//       player: player.publicKey,
//       gameAccount,
//     })
//     .signers([player])
//     .rpc();
// }

// /**
//  * Reject a draw offer
//  * @param program Anchor program instance
//  * @param player Player rejecting the draw
//  * @param gameAccount Game account
//  */
// export async function rejectDraw(
//   program: Program<Chess>,
//   player: Keypair,
//   gameAccount: PublicKey
// ): Promise<void> {
//   await program.methods
//     .rejectDraw()
//     .accounts({
//       player: player.publicKey,
//       gameAccount,
//     })
//     .signers([player])
//     .rpc();
// }

// /**
//  * Cancel a game
//  * @param program Anchor program instance
//  * @param player Game creator cancelling the game
//  * @param gameAccount Game account
//  */
// export async function cancelGame(
//   program: Program<Chess>,
//   player: Keypair,
//   gameAccount: PublicKey
// ): Promise<void> {
//   await program.methods
//     .cancelGame()
//     .accounts({
//       player: player.publicKey,
//       gameAccount,
//     })
//     .signers([player])
//     .rpc();
// }

// /**
//  * Claim winnings from a finished game
//  * @param program Anchor program instance
//  * @param claimer Player claiming winnings
//  * @param params Claim parameters
//  */
// export async function claimWinnings(
//   program: Program<Chess>,
//   claimer: Keypair,
//   params: {
//     platformConfig: PublicKey;
//     platformTokenAccount: PublicKey;
//     integratorConfig: PublicKey;
//     integratorTokenAccount: PublicKey;
//     gameAccount: PublicKey;
//     tokenMint: PublicKey;
//     tokenVault: PublicKey;
//   }
// ): Promise<void> {
//   // Find game authority PDA
//   const [gameAuthority, _] = findGameAuthorityPDA();

//   // Get claimer's token account
//   const playerTokenAccount = getAssociatedTokenAddressSync(
//     params.tokenMint,
//     claimer.publicKey
//   );

//   await program.methods
//     .claimWinnings()
//     .accounts({
//       claimer: claimer.publicKey,
//       platformConfig: params.platformConfig,
//       platformTokenAccount: params.platformTokenAccount,
//       integratorConfig: params.integratorConfig,
//       integratorTokenAccount: params.integratorTokenAccount,
//       gameAuthority,
//       tokenMint: params.tokenMint,
//       tokenVault: params.tokenVault,
//       playerTokenAccount,
//       gameAccount: params.gameAccount,
//       associatedTokenProgram:
//         anchor.spl.associatedToken.ASSOCIATED_TOKEN_PROGRAM_ID,
//       tokenProgram: anchor.spl.token.TOKEN_PROGRAM_ID,
//       systemProgram: anchor.web3.SystemProgram.programId,
//     })
//     .signers([claimer])
//     .rpc();
// }

// /**
//  * Close a game account
//  * @param program Anchor program instance
//  * @param player Player closing the game
//  * @param gameAccount Game account
//  */
// export async function closeGame(
//   program: Program<Chess>,
//   player: Keypair,
//   gameAccount: PublicKey
// ): Promise<void> {
//   await program.methods
//     .closeGame()
//     .accounts({
//       player: player.publicKey,
//       gameAccount,
//     })
//     .signers([player])
//     .rpc();
// }

// /**
//  * Wait for a specific number of confirmations for a transaction
//  * @param connection Solana connection
//  * @param signature Transaction signature
//  * @param confirmations Number of confirmations to wait for
//  */
// export async function waitForConfirmations(
//   connection: Connection,
//   signature: string,
//   confirmations: number = 1
// ): Promise<void> {
//   const blockhashInfo = await connection.getLatestBlockhash();
//   await connection.confirmTransaction({
//     blockhash: blockhashInfo.blockhash,
//     lastValidBlockHeight: blockhashInfo.lastValidBlockHeight,
//     signature,
//   });
// }
