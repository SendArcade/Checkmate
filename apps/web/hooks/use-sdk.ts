import { useMemo } from "react";
import { useWallet } from "./use-game-wallet";
import { ChessGameClient } from "@/lib/sdk";
import { useRpc } from "@/components/solana-provider";
import { WalletWithMetadata } from "@privy-io/react-auth";

export function useSdk() {
  const { rpc, rpcSubscriptions, erRpc, erRpcSubscriptions } = useRpc();
  const { wallet } = useWallet();

  const sdk = useMemo(() => {
    return new ChessGameClient(
      rpc,
      rpcSubscriptions,
      erRpc,
      erRpcSubscriptions,
      wallet ||
        ({
          address: "11111111111111111111111111111111",
        } as WalletWithMetadata)
    );
  }, [rpc, rpcSubscriptions, erRpc, erRpcSubscriptions, wallet]);

  return {
    sdk,
  };
}
