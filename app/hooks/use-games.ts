import { useEffect, useRef, useCallback } from "react";
import { Connection, PublicKey, AccountInfo } from "@solana/web3.js";
import useSWR from "swr";
import { GameAccountData, GameEscrowData, GameStatus } from "@/lib/sdk";
import { useSdk } from "./use-sdk";

interface UseGameConfig {
  enabled?: boolean;
  subscribeToUpdates?: boolean;
}

interface UseGameResult {
  data: GameAccountData | null | undefined;
  error: any;
  isLoading: boolean;
  isError: boolean;
  refetch: () => Promise<GameAccountData | null | undefined>;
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
        // Try to get game from custom RPC (true = custom RPC)
        const game = await sdk.getGameAccount(Number(id), true);
        if (!game) {
          // If not found, fallback to default RPC (false = default RPC)
          return sdk.getGameAccount(Number(id));
        }
        return game;
      } catch (error) {
        console.error("Error fetching game account:", error);
        return sdk.getGameAccount(Number(id));
      }
    },
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      shouldRetryOnError: false,
    }
  );

  const subscribeToAccountInfo = useCallback(
    (
      connection: Connection,
      address: PublicKey,
      onAccountChange: (
        accountInfo: AccountInfo<Buffer<ArrayBufferLike>> | null
      ) => void
    ) => {
      let ignoreFetch = false;

      connection.getAccountInfo(address).then(
        (accountInfo) => {
          if (ignoreFetch) {
            return;
          }
          onAccountChange(accountInfo);
        },
        (error) => {
          console.log("Error fetching accountInfo", error);
          onAccountChange(null);
        }
      );

      const subscription = connection.onAccountChange(
        address,
        (accountInfo) => {
          ignoreFetch = true;
          onAccountChange(accountInfo);
        }
      );

      return () => {
        ignoreFetch = true;
        connection.removeAccountChangeListener(subscription);
      };
    },
    []
  );

  const parseAccountData = useCallback(
    async (
      accountInfo: AccountInfo<Buffer> | null
    ): Promise<GameAccountData | null> => {
      if (!accountInfo) {
        return null;
      }

      try {
        // @ts-expect-error
        const decoded = sdk.program.account.gameAccount.coder.accounts.decode(
          "gameAccount",
          accountInfo.data
        );

        return sdk["parseGameAccountData"](decoded);
      } catch (error) {
        console.error("Error parsing account data:", error);
        // Dont need it
        try {
          const decoded =
            // @ts-expect-error
            sdk.program.account.gameAccount.coder.accounts.decode(
              "gameAccount",
              accountInfo.data
            );
          return sdk["parseGameAccountData"](decoded);
        } catch (fallbackError) {
          console.error("Fallback parsing also failed:", fallbackError);
          return null;
        }
      }
    },
    []
  );

  const getGameAccountPDA = useCallback(
    (gameId: number): PublicKey | null => {
      try {
        const [gameAccountPDA] = sdk.getGameAccountPDA(gameId);
        return gameAccountPDA;
      } catch (error) {
        console.error("Error getting game account PDA:", error);
        return null;
      }
    },
    [sdk]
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

    const gameAccountPDA = getGameAccountPDA(Number(gameId));
    if (!gameAccountPDA) {
      console.error("Could not get game account PDA");
      return;
    }

    // Try custom RPC first, fallback to default RPC
    // let connection: Connection;
    // try {
    //   const customSdk = new ChessGameSDK(wallet, true);
    //   connection = customSdk.connection;
    // } catch (error) {
    //   console.warn(
    //     "Custom RPC failed, using default RPC for subscription:",
    //     error
    //   );
    //   const defaultSdk = new ChessGameSDK(wallet, false);
    //   connection = defaultSdk.connection;
    // }
    const connection = new Connection(
      data.gameStatus === GameStatus.InProgress
        ? process.env.NEXT_PUBLIC_ER_RPC_URL!
        : process.env.NEXT_PUBLIC_RPC_URL!,
      "confirmed"
    );
    console.log(`Setting up subscription for game ${gameId}`);

    const unsubscribe = subscribeToAccountInfo(
      connection,
      gameAccountPDA,
      async (accountInfo) => {
        if (!accountInfo) {
          console.warn("Account info is null, game might be closed");
          return;
        }

        try {
          const parsedData = await parseAccountData(accountInfo);
          if (parsedData) {
            mutate(parsedData, false); // false = don't revalidate
            console.log(`Game ${gameId} data updated via subscription`);
          }
        } catch (error) {
          console.error("Error processing subscription update:", error);
        }
      }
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
    // wallet,
    subscribeToUpdates,
    enabled,
    subscribeToAccountInfo,
    parseAccountData,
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

  const refetch = async (): Promise<GameAccountData | null | undefined> => {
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
  data: GameAccountData[] | undefined;
  error: Error | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: () => Promise<GameAccountData[] | undefined>;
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

  const refetch = async (): Promise<GameAccountData[] | undefined> => {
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

interface UseGameEscrowConfig {
  enabled?: boolean;
  onError?: (error: Error) => void;
  onSuccess?: (data: number) => void;
}

interface UseGameEscrowResult {
  data?: GameEscrowData | null;
  error: Error | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: () => Promise<GameEscrowData | null | undefined>;
}

export function useGameEscrow(
  gameId?: number,
  config: UseGameEscrowConfig = {}
): UseGameEscrowResult {
  const { enabled = true } = config;

  const { sdk } = useSdk();

  const cacheKey = enabled && gameId ? ["game-escrow", gameId] : null;

  const { data, error, isLoading, mutate } = useSWR(
    cacheKey,
    ([_, id]) => {
      return sdk.getGameEscrowData(Number(id));
    },
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      shouldRetryOnError: false,
    }
  );

  const refetch = async (): Promise<GameEscrowData | null | undefined> => {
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
