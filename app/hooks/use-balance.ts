import useSWR from "swr";
import { PublicKey, Connection, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { useConnection } from "@solana/wallet-adapter-react";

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
  connection: Connection
): Promise<number> {
  const publicKey = new PublicKey(key);
  const lamports = await connection.getBalance(publicKey);

  return lamports / LAMPORTS_PER_SOL;
}

export function useBalance(
  publicKey: PublicKey | string | null | undefined,
  config: UseBalanceConfig = {}
): UseBalanceResult {
  const {
    enabled = true,
    onError = (error) => console.error("Balance fetch error:", error),
    onSuccess = () => {},
  } = config;

  const { connection } = useConnection();

  const keyString = publicKey
    ? typeof publicKey === "string"
      ? publicKey
      : publicKey.toBase58()
    : null;

  const cacheKey = enabled && keyString ? ["solana-balance", keyString] : null;

  const { data, error, isLoading, mutate } = useSWR(
    cacheKey,
    ([_, key]) => fetchBalance(key, connection),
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
