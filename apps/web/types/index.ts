import type { AccountInfoBase } from "@solana/kit";

export type GetAccountInfoApiResponse<T> = (AccountInfoBase & T) | null;
