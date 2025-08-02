import type {
  GetProgramAccountsMemcmpFilter,
  Account,
  GetProgramAccountsApi,
  Rpc,
} from "@solana/kit";
import { getBase58Decoder } from "@solana/kit";
import {
  CHESS_PROGRAM_ADDRESS,
  GAME_ACCOUNT_DISCRIMINATOR,
  GameAccount,
  getGameAccountDecoder,
} from "./generated";
import { fetchDecodedProgramAccounts } from "./utils";

type GameAccountFilter = GetProgramAccountsMemcmpFilter & {
  readonly __kind: unique symbol;
};

export async function fetchAllGameAccountWithFilter(
  rpc: Rpc<GetProgramAccountsApi>,
  ...filters: GameAccountFilter[]
): Promise<Account<GameAccount>[]> {
  const discriminator = getBase58Decoder().decode(GAME_ACCOUNT_DISCRIMINATOR);
  const discriminatorFilter: GetProgramAccountsMemcmpFilter = {
    memcmp: {
      offset: BigInt(0),
      // @ts-expect-error
      bytes: discriminator,
      encoding: "base58",
    },
  };
  return fetchDecodedProgramAccounts(
    rpc,
    CHESS_PROGRAM_ADDRESS,
    [discriminatorFilter, ...filters],
    getGameAccountDecoder()
  );
}
