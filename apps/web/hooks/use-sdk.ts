import { useMemo } from "react";
import { useWallet } from "./use-game-wallet";
import { ChessGameClient } from "@/lib/sdk";
import { useRpc } from "@/components/solana-provider";

export function useSdk() {
  const { rpc, rpcSubscriptions, erRpc, erRpcSubscriptions } = useRpc();
  const { wallet } = useWallet();

  const sdk = useMemo(() => {
    return new ChessGameClient(
      rpc,
      rpcSubscriptions,
      erRpc,
      erRpcSubscriptions,
      wallet
    );
  }, [rpc, rpcSubscriptions, erRpc, erRpcSubscriptions, wallet]);

  return {
    sdk,
  };
}
