import { PublicKey } from "@solana/web3.js";
import { PROGRAM_ID, SEEDS } from "./constants";
import BN from "bn.js";

/**
 * Find platform config PDA
 * @returns [address, bump]
 */
export function findPlatformConfigPDA(): [PublicKey, number] {
  return PublicKey.findProgramAddressSync([SEEDS.PLATFORM_CONFIG], PROGRAM_ID);
}

/**
 * Find integrator config PDA
 * @param integratorId Integrator's unique identifier
 * @returns [address, bump]
 */
export function findIntegratorConfigPDA(
  integratorId: PublicKey
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [SEEDS.INTEGRATOR, integratorId.toBuffer()],
    PROGRAM_ID
  );
}

/**
 * Find game account PDA
 * @param integratorId Integrator's unique identifier
 * @param gameId Game's unique ID (typically a sequential number)
 * @returns [address, bump]
 */
export function findGamePDA(
  integratorId: PublicKey,
  gameId: BN
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [SEEDS.GAME, integratorId.toBuffer(), gameId.toArrayLike(Buffer, "le", 8)],
    PROGRAM_ID
  );
}

/**
 * Find game authority PDA
 * @returns [address, bump]
 */
export function findGameAuthorityPDA(): [PublicKey, number] {
  return PublicKey.findProgramAddressSync([SEEDS.GAME_AUTHORITY], PROGRAM_ID);
}

/**
 * Find token vault PDA
 * @param tokenMint Token mint address
 * @param gameAccount Game account address
 * @returns [address, bump]
 */
export function findTokenVaultPDA(
  tokenMint: PublicKey,
  gameAccount: PublicKey
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [SEEDS.TOKEN_VAULT, tokenMint.toBuffer(), gameAccount.toBuffer()],
    PROGRAM_ID
  );
}

/**
 * Find move history PDA
 * @param gameAccount Game account address
 * @returns [address, bump]
 */
export function findMoveHistoryPDA(
  gameAccount: PublicKey
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [SEEDS.MOVE_HISTORY, gameAccount.toBuffer()],
    PROGRAM_ID
  );
}

/**
 * Find player profile PDA
 * @param playerPublicKey Player's public key
 * @returns [address, bump]
 */
export function findPlayerProfilePDA(
  playerPublicKey: PublicKey
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [SEEDS.PLAYER_PROFILE, playerPublicKey.toBuffer()],
    PROGRAM_ID
  );
}
