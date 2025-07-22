import type { Address, ProgramDerivedAddress } from "@solana/kit";
import {
  getAddressEncoder,
  getProgramDerivedAddress,
  getU64Encoder,
} from "@solana/kit";
import { CHESS_PROGRAM_ADDRESS } from "./generated/programs/chess";

import { CHESS_CONSTANTS, DELEGATION_PROGRAM_ADDRESS } from "./constants";

/**
 * Get PDA for platform configuration account
 */
export async function getPlatformConfigPDA(): Promise<ProgramDerivedAddress> {
  return await getProgramDerivedAddress({
    programAddress: CHESS_PROGRAM_ADDRESS,
    seeds: [CHESS_CONSTANTS.SEEDS.PLATFORM_CONFIG],
  });
}

/**
 * Get PDA for game authority account
 */
export async function getGameAuthorityPDA(): Promise<ProgramDerivedAddress> {
  return await getProgramDerivedAddress({
    programAddress: CHESS_PROGRAM_ADDRESS,
    seeds: [CHESS_CONSTANTS.SEEDS.GAME_AUTHORITY],
  });
}

/**
 * Get PDA for integrator configuration account
 */
export async function getIntegratorConfigPDA(
  integratorId: Address
): Promise<ProgramDerivedAddress> {
  return await getProgramDerivedAddress({
    programAddress: CHESS_PROGRAM_ADDRESS,
    seeds: [
      CHESS_CONSTANTS.SEEDS.INTEGRATOR_CONFIG,
      getAddressEncoder().encode(integratorId),
    ],
  });
}

/**
 * Get PDA for game account
 */
export async function getGameAccountPDA(
  integratorId: Address,
  gameId: bigint
): Promise<ProgramDerivedAddress> {
  return await getProgramDerivedAddress({
    programAddress: CHESS_PROGRAM_ADDRESS,
    seeds: [
      CHESS_CONSTANTS.SEEDS.GAME,
      getAddressEncoder().encode(integratorId),
      getU64Encoder().encode(gameId),
    ],
  });
}

/**
 * Get PDA for game token vault account
 */
export async function getGameTokenVaultPDA(
  mint: Address,
  gameAccount: Address
): Promise<ProgramDerivedAddress> {
  return await getProgramDerivedAddress({
    programAddress: CHESS_PROGRAM_ADDRESS,
    seeds: [
      CHESS_CONSTANTS.SEEDS.TOKEN_VAULT,
      getAddressEncoder().encode(mint),
      getAddressEncoder().encode(gameAccount),
    ],
  });
}

/**
 * Get PDA for move history account
 */
export async function getMoveHistoryPDA(
  gameAccount: Address
): Promise<ProgramDerivedAddress> {
  return await getProgramDerivedAddress({
    programAddress: CHESS_PROGRAM_ADDRESS,
    seeds: [
      CHESS_CONSTANTS.SEEDS.MOVE_HISTORY,
      getAddressEncoder().encode(gameAccount),
    ],
  });
}

export async function delegationRecordPdaFromDelegatedAccount(
  delegatedAccount: Address
): Promise<ProgramDerivedAddress> {
  return await getProgramDerivedAddress({
    programAddress: DELEGATION_PROGRAM_ADDRESS,
    seeds: ["delegation", getAddressEncoder().encode(delegatedAccount)],
  });
}

export async function delegationMetadataPdaFromDelegatedAccount(
  delegatedAccount: Address
): Promise<ProgramDerivedAddress> {
  return await getProgramDerivedAddress({
    programAddress: DELEGATION_PROGRAM_ADDRESS,
    seeds: [
      "delegation-metadata",
      getAddressEncoder().encode(delegatedAccount),
    ],
  });
}

export async function delegateBufferPdaFromDelegatedAccountAndOwnerProgram(
  delegatedAccount: Address,
  ownerProgramId: Address
) {
  return await getProgramDerivedAddress({
    programAddress: ownerProgramId,
    seeds: ["buffer", getAddressEncoder().encode(delegatedAccount)],
  });
}
