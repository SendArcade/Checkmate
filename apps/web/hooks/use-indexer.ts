"use client";

import useSWR from "swr";
import {
  getGames,
  getGame,
  getLeaderboard,
  getPlayer,
  type GameFilters,
  type GamesListResponse,
  type LeaderboardFilters,
  type LeaderboardResponse,
  type PlayerProfile,
} from "@/lib/api";

/** Games list from the indexer API (lobby, games browser). */
export function useGamesApi(
  filters: GameFilters = {},
  refreshInterval?: number
): { data: GamesListResponse | undefined; error: any; isLoading: boolean; refetch: () => void } {
  const key = filters ? ["api-games", JSON.stringify(filters)] : null;
  const { data, error, isLoading, mutate } = useSWR(
    key,
    () => getGames(filters),
    {
      refreshInterval,
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    }
  );
  return { data, error, isLoading, refetch: () => mutate() };
}

export function useGameApi(gameId: string | number | null) {
  const key = gameId !== null ? ["api-game", String(gameId)] : null;
  const { data, error, isLoading, mutate } = useSWR(
    key,
    () => getGame(String(gameId)),
    { refreshInterval: 5000, revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return { data, error, isLoading, refetch: () => mutate() };
}

export function useLeaderboard(
  filters: LeaderboardFilters = {},
  refreshInterval?: number
): { data: LeaderboardResponse | undefined; error: any; isLoading: boolean } {
  const key = ["api-leaderboard", JSON.stringify(filters)];
  const { data, error, isLoading } = useSWR(
    key,
    () => getLeaderboard(filters),
    { refreshInterval, revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return { data, error, isLoading };
}

export function usePlayer(pubkey: string | null) {
  const key = pubkey ? ["api-player", pubkey] : null;
  const { data, error, isLoading, mutate } = useSWR(
    key,
    () => getPlayer(pubkey as string),
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  return { data, error, isLoading, refetch: () => mutate() };
}
