import useSWR from "swr";
import { Rpc, SolanaRpcApiMainnet } from "@solana/rpc";
import { Address, address } from "@solana/kit";
import {
  findAssociatedTokenPda,
  TOKEN_PROGRAM_ADDRESS,
} from "@solana-program/token";
import { useRpc } from "@/components/solana-provider";

interface UseBalanceConfig {
  enabled?: boolean;
  onError?: (error: Error) => void;
  onSuccess?: (data: number) => void;
}

interface UseBalanceResult {
  data: number | undefined;
  error: Error | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: () => Promise<number | undefined>;
}

export function toFixed(n: number, fixed: number): number {
  return ~~(Math.pow(10, fixed) * n) / Math.pow(10, fixed);
}

async function fetchBalance(
  key: string,
  rpc: Rpc<SolanaRpcApiMainnet>
): Promise<number> {
  const publicKey = address(key);
  const { value } = await rpc.getBalance(publicKey).send();

  return Number(value) / 1_000_000_000;
}

export function useBalance(
  publicKey: Address | string | null | undefined,
  config: UseBalanceConfig = {}
): UseBalanceResult {
  const {
    enabled = true,
    onError = (error) => console.error("Balance fetch error:", error),
    onSuccess = () => {},
  } = config;

  const { rpc } = useRpc();

  const keyString = publicKey
    ? typeof publicKey === "string"
      ? publicKey
      : publicKey
    : null;

  const cacheKey = enabled && keyString ? ["solana-balance", keyString] : null;

  const { data, error, isLoading, mutate } = useSWR(
    cacheKey,
    ([_, key]) => fetchBalance(key!, rpc),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      shouldRetryOnError: false,
      onError,
      onSuccess,
    }
  );

  const refetch = async (): Promise<number | undefined> => {
    return await mutate();
  };

  return {
    data,
    error,
    isLoading,
    isError: !!error,
    refetch,
  };
}

interface UseSplBalanceConfig {
  enabled?: boolean;
  onError?: (error: Error) => void;
  onSuccess?: (data: number) => void;
}

interface UseSplBalanceResult {
  data: number | undefined;
  error: Error | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: () => Promise<number | undefined>;
}

async function fetchSplBalance(
  walletKey: string,
  mintKey: string,
  rpc: Rpc<SolanaRpcApiMainnet>
): Promise<number> {
  try {
    const walletPublicKey = address(walletKey);
    const mintPublicKey = address(mintKey);

    const [associatedTokenAddress] = await findAssociatedTokenPda({
      mint: mintPublicKey,
      owner: walletPublicKey,
      tokenProgram: TOKEN_PROGRAM_ADDRESS,
    });

    // Get the token account info
    const balance = await rpc
      .getTokenAccountBalance(associatedTokenAddress)
      .send();

    return Number(balance.value.uiAmountString || 0);
  } catch (error) {
    console.error("Error fetching SPL balance:", error);
    return 0;
  }
}

export function useSplBalance(
  publicKey: Address | string | null | undefined,
  mintAddress: Address | string | null | undefined,
  config: UseSplBalanceConfig = {}
): UseSplBalanceResult {
  const {
    enabled = true,
    onError = (error) => console.error("SPL Balance fetch error:", error),
    onSuccess = () => {},
  } = config;

  const { rpc } = useRpc();

  const walletKeyString = publicKey
    ? typeof publicKey === "string"
      ? publicKey
      : publicKey
    : null;

  const mintKeyString = mintAddress
    ? typeof mintAddress === "string"
      ? mintAddress
      : mintAddress
    : null;

  const cacheKey =
    enabled && walletKeyString && mintKeyString
      ? ["spl-balance", walletKeyString, mintKeyString]
      : null;

  const { data, error, isLoading, mutate } = useSWR(
    cacheKey,
    ([, walletKey, mintKey]) => fetchSplBalance(walletKey!, mintKey!, rpc),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      shouldRetryOnError: false,
      onError,
      onSuccess,
    }
  );

  const refetch = async (): Promise<number | undefined> => {
    return await mutate();
  };

  return {
    data,
    error,
    isLoading,
    isError: !!error,
    refetch,
  };
}
