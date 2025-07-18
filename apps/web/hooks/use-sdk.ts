import { AnchorWallet } from "@solana/wallet-adapter-react";
import { isVersionedTransaction } from "@solana/wallet-adapter-base";
import { Keypair } from "@solana/web3.js";
import { useMemo } from "react";
import bs58 from "bs58";
import { useGameWallet } from "./use-game-wallet";
import { ChessGameClient } from "@/lib/sdk";

export function useSdk() {
  const { gameWallet } = useGameWallet();

  const sdk = useMemo(() => {
    let keypair;
    if (!gameWallet) {
      keypair = Keypair.generate();
    } else {
      const { privateKey } = gameWallet;
      keypair = Keypair.fromSecretKey(bs58.decode(privateKey));
    }

    const wallet: AnchorWallet = {
      publicKey: keypair.publicKey,
      signTransaction: async (tx) => {
        if (isVersionedTransaction(tx)) {
          tx.sign([keypair]);
        } else {
          tx.partialSign(keypair);
        }

        return tx;
      },
      signAllTransactions: async (txs) => {
        return txs.map((t) => {
          if (isVersionedTransaction(t)) {
            t.sign([keypair]);
          } else {
            t.partialSign(keypair);
          }
          return t;
        });
      },
    };

    return new ChessGameClient(wallet);
  }, [gameWallet]);

  return {
    sdk,
  };
}
