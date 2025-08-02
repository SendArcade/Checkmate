import { useEffect, useRef, useCallback } from "react";
import useSWR from "swr";
import { GameAccount, GameStatus, getGameAccountPDA } from "@checkmate/sdk";
import { useSdk } from "./use-sdk";

interface UseGameConfig {
  enabled?: boolean;
  subscribeToUpdates?: boolean;
}

interface UseGameResult {
  data: GameAccount | null | undefined;
  error: any;
  isLoading: boolean;
  isError: boolean;
  refetch: () => Promise<GameAccount | null | undefined>;
  isSubscribed: boolean;
}

export function useGame(
  gameId: string | number,
  config: UseGameConfig = {}
): UseGameResult {
  const { enabled = true, subscribeToUpdates = true } = config;
  const { sdk } = useSdk();

  const subscriptionRef = useRef<(() => void) | null>(null);
  const isSubscribedRef = useRef(false);
  const currentGameIdRef = useRef<string | number | null>(null);

  const cacheKey = enabled ? ["game", gameId] : null;

  const { data, error, isLoading, mutate } = useSWR(
    cacheKey,
    async ([_, id]) => {
      try {
        const game = await sdk.getGameAccount(Number(id));
        return game;
      } catch (error) {
        console.error("Error fetching game account:", error);
        return null;
      }
    },
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      shouldRetryOnError: false,
    }
  );

  const cleanupSubscription = useCallback(() => {
    if (subscriptionRef.current) {
      subscriptionRef.current();
      subscriptionRef.current = null;
      isSubscribedRef.current = false;
    }
  }, []);

  useEffect(() => {
    cleanupSubscription();

    // Only subscribe if:
    // 1. Subscription is enabled
    // 2. We have game data
    // 3. Game is in progress
    // 4. We have a wallet
    if (
      !subscribeToUpdates ||
      !data ||
      data.gameStatus === GameStatus.Finished ||
      data.gameStatus === GameStatus.Cancelled ||
      data.gameStatus === GameStatus.Disputed ||
      data.gameStatus === GameStatus.TimedOut ||
      !enabled
    ) {
      return;
    }

    console.log(`Setting up subscription for game ${gameId}`);

    const unsubscribe = sdk.subscribeToGameAccount(
      Number(gameId),
      async (gameAccount) => {
        if (!gameAccount) {
          return;
        }
        try {
          mutate(gameAccount, false); // false = don't revalidate
        } catch (error) {
          console.error("Error processing subscription update:", error);
        }
      },
      data.gameStatus === GameStatus.InProgress
    );

    // Store subscription cleanup function
    subscriptionRef.current = unsubscribe;
    isSubscribedRef.current = true;
    currentGameIdRef.current = gameId;

    return () => {
      cleanupSubscription();
    };
  }, [
    data,
    gameId,
    subscribeToUpdates,
    enabled,
    getGameAccountPDA,
    mutate,
    cleanupSubscription,
  ]);

  useEffect(() => {
    return () => {
      cleanupSubscription();
    };
  }, [cleanupSubscription]);

  useEffect(() => {
    if (
      currentGameIdRef.current !== null &&
      currentGameIdRef.current !== gameId
    ) {
      cleanupSubscription();
    }
  }, [gameId, cleanupSubscription]);

  const refetch = async (): Promise<GameAccount | null | undefined> => {
    return await mutate();
  };

  return {
    data,
    error,
    isLoading,
    isError: !!error,
    refetch,
    isSubscribed: isSubscribedRef.current,
  };
}

interface UseGamesConfig {
  enabled?: boolean;
  onError?: (error: Error) => void;
  onSuccess?: (data: number) => void;
}

interface UseGamesResult {
  data: GameAccount[] | undefined;
  error: Error | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: () => Promise<GameAccount[] | undefined>;
}

export function useGames(config: UseGamesConfig = {}): UseGamesResult {
  const { enabled = true } = config;

  const { sdk } = useSdk();

  const cacheKey = enabled ? ["game-list"] : null;

  const { data, error, isLoading, mutate } = useSWR(
    cacheKey,
    () => {
      return sdk.getGames();
    },
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      shouldRetryOnError: false,
    }
  );

  const refetch = async (): Promise<GameAccount[] | undefined> => {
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
