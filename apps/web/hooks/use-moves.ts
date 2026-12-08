"use client";

import useSWR from "swr";
import { useRpc } from "@/components/solana-provider";
import { INTEGRATOR_ID } from "@/lib/sdk";
import { fetchMoveHistory } from "@/lib/moves";
import type { OnchainMove } from "@/lib/chess";

/** On-chain move history for a game (replayed client-side for SAN notation). */
export function useMoves(gameId: string | number | null, refreshInterval = 4000) {
  const { rpc } = useRpc();
  const key = gameId !== null ? ["moves", String(gameId)] : null;
  const { data, error, isLoading, mutate } = useSWR(
    key,
    async (): Promise<OnchainMove[]> => {
      try {
        return await fetchMoveHistory(rpc, INTEGRATOR_ID, BigInt(gameId as any));
      } catch (e) {
        console.error("Failed to fetch move history:", e);
        return [];
      }
    },
    { refreshInterval, revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return { moves: data, error, isLoading, refetch: () => mutate() };
}
