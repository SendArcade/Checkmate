import { useMemo } from "react";
import { useGameWallet } from "./use-game-wallet";
import { ChessGameClient } from "@/lib/sdk";
import { useRpc } from "@/components/solana-provider";

export function useSdk() {
  const { rpc, rpcSubscriptions, erRpc, erRpcSubscriptions } = useRpc();
  const { gameWallet } = useGameWallet();

  const sdk = useMemo(() => {
    return new ChessGameClient(
      rpc,
      rpcSubscriptions,
      erRpc,
      erRpcSubscriptions,
      gameWallet
    );
  }, [rpc, rpcSubscriptions, erRpc, erRpcSubscriptions, gameWallet]);

  return {
    sdk,
  };
}
