import { PublicKey } from "@solana/web3.js";
import { CHESS_CONSTANTS, CHESS_PROGRAM_ID } from "./constants";
import { BN } from "bn.js";

/**
 * Get PDA for game registry account
 */
export function getGameRegistryPDA(): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from(CHESS_CONSTANTS.SEEDS.GAME_REGISTRY)],
    CHESS_PROGRAM_ID
  );
}

/**
 * Get PDA for game account
 */
export function getGameAccountPDA(gameId: number): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [
      Buffer.from(CHESS_CONSTANTS.SEEDS.GAME),
      new BN(gameId).toArrayLike(Buffer, "le", 8),
    ],
    CHESS_PROGRAM_ID
  );
}

/**
 * Get PDA for game escrow account
 */
export function getGameEscrowPDA(gameAccount: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from(CHESS_CONSTANTS.SEEDS.GAME_ESCROW), gameAccount.toBuffer()],
    CHESS_PROGRAM_ID
  );
}

/**
 * Get PDA for move history account
 */
export function getMoveHistoryPDA(gameAccount: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from(CHESS_CONSTANTS.SEEDS.MOVE_HISTORY), gameAccount.toBuffer()],
    CHESS_PROGRAM_ID
  );
}
