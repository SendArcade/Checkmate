import { PublicKey } from "@solana/web3.js";
import { CHESS_CONSTANTS, CHESS_PROGRAM_ID } from "./constants";
import { BN } from "bn.js";

/**
 * Get PDA for platform configuration account
 */
export function getPlatformConfigPDA(): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from(CHESS_CONSTANTS.SEEDS.PLATFORM_CONFIG)],
    CHESS_PROGRAM_ID
  );
}

/**
 * Get PDA for game authority account
 */
export function getGameAuthorityPDA(): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from(CHESS_CONSTANTS.SEEDS.GAME_AUTHORITY)],
    CHESS_PROGRAM_ID
  );
}

/**
 * Get PDA for integrator configuration account
 */
export function getIntegratorConfigPDA(
  integratorId: PublicKey
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [
      Buffer.from(CHESS_CONSTANTS.SEEDS.INTEGRATOR_CONFIG),
      integratorId.toBuffer(),
    ],
    CHESS_PROGRAM_ID
  );
}

/**
 * Get PDA for game account
 */
export function getGameAccountPDA(
  integratorId: PublicKey,
  gameId: number
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [
      Buffer.from(CHESS_CONSTANTS.SEEDS.GAME),
      integratorId.toBuffer(),
      new BN(gameId).toArrayLike(Buffer, "le", 8),
    ],
    CHESS_PROGRAM_ID
  );
}

/**
 * Get PDA for game token vault account
 */
export function getGameTokenVaultPDA(
  mint: PublicKey,
  gameAccount: PublicKey
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [
      Buffer.from(CHESS_CONSTANTS.SEEDS.TOKEN_VAULT),
      mint.toBuffer(),
      gameAccount.toBuffer(),
    ],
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
