"use client";

import {
  usePrivy,
  type PrivyInterface,
  Wallet,
  type WalletWithMetadata,
} from "@privy-io/react-auth";
import {
  useConnectedStandardWallets,
  type ConnectedStandardSolanaWallet,
} from "@privy-io/react-auth/solana";
import { useEffect, useState, useCallback, useMemo } from "react";
import bs58 from "bs58";
import { useBalance } from "./use-balance";
import { useIsWalletConnected } from "./use-wallet";
import { useSelectedWalletAccount } from "@/components/solana-provider";
import {
  address,
  Address,
  createKeyPairSignerFromBytes,
  getBase58Encoder,
  KeyPairSigner,
} from "@solana/kit";
import { extractKeypairBytes } from "@/lib/utils";

// interface UseGameWalletReturn {
//   isConnected: boolean;
//   gameWallet: KeyPairSigner | null;
//   isFirstTime: boolean;
//   balance: number;
//   isLowBalance: boolean;
//   isLoading: boolean;
//   refreshBalance: () => Promise<number | undefined>;
//   createGameWallet: (key: Address) => Promise<KeyPairSigner>;
// }

// const GAME_WALLET_KEY = "solana_game_wallet";

// export function useGameWallet(): UseGameWalletReturn {
//   const { selectedWalletAccount } = useSelectedWalletAccount();
//   const isConnected = useIsWalletConnected();

//   const [gameWallet, setGameWallet] = useState<KeyPairSigner | null>(null);
//   const [isFirstTime, setIsFirstTime] = useState(false);
//   const [isLoading, setIsLoading] = useState(false);

//   const { data: balance, refetch: refreshBalance } = useBalance(
//     gameWallet?.address
//   );

//   const isLowBalance = balance ? balance < 0.1 : false;

//   // Create a new game wallet keypair
//   const createGameWallet = useCallback(
//     async (key: Address): Promise<KeyPairSigner> => {
//       const bytes = await extractKeypairBytes();
//       const signer = await createKeyPairSignerFromBytes(bytes);

//       // Store in localStorage
//       const walletKey = `${GAME_WALLET_KEY}_${key.toString()}`;
//       localStorage.setItem(walletKey, bs58.encode(bytes));
//       setGameWallet(signer);
//       setIsFirstTime(true);

//       return signer;
//     },
//     []
//   );

//   // Load existing game wallet or create new one
//   useEffect(() => {
//     if (!isConnected || !selectedWalletAccount) {
//       setGameWallet(null);
//       setIsFirstTime(false);
//       return;
//     }

//     const walletKey = `${GAME_WALLET_KEY}_${selectedWalletAccount.address}`;
//     const storedWallet = localStorage.getItem(walletKey);

//     async function checkWallet(storedWallet: string, connectedWallet: Address) {
//       try {
//         let parsedWallet;
//         try {
//           parsedWallet = JSON.parse(storedWallet);
//         } catch (error) {
//           parsedWallet = storedWallet;
//         }
//         let signer;
//         if (
//           typeof parsedWallet === "object" &&
//           parsedWallet.privateKey &&
//           parsedWallet.publicKey
//         ) {
//           signer = await createKeyPairSignerFromBytes(
//             getBase58Encoder().encode(parsedWallet.privateKey)
//           );
//         } else {
//           const bytes = bs58.decode(parsedWallet);
//           signer = await createKeyPairSignerFromBytes(bytes);
//         }

//         setGameWallet(signer);
//         setIsFirstTime(false);
//       } catch (error) {
//         console.error("Error parsing stored wallet:", error);
//         createGameWallet(connectedWallet);
//       }
//     }

//     if (storedWallet) {
//       checkWallet(storedWallet, address(selectedWalletAccount.address));
//     } else {
//       createGameWallet(address(selectedWalletAccount.address));
//     }
//   }, [isConnected, selectedWalletAccount]);

//   useEffect(() => {
//     if (gameWallet && selectedWalletAccount) {
//       const walletKey = `${GAME_WALLET_KEY}_${selectedWalletAccount.address}`;
//       // localStorage.setItem(walletKey, JSON.stringify(gameWallet));
//     }
//   }, [gameWallet, selectedWalletAccount]);

//   return {
//     isConnected,
//     gameWallet,
//     isFirstTime,
//     isLowBalance,
//     isLoading,
//     balance: balance || 0,
//     refreshBalance,
//     createGameWallet,
//   };
// }

export function useWallet() {
  const { user, ...rest } = usePrivy();
  const { wallets } = useConnectedStandardWallets();

  const gameWallet = useMemo(() => {
    const linkedAccount = user?.linkedAccounts?.find(
      (account) =>
        (account as WalletWithMetadata).chainType === "solana" &&
        (account as WalletWithMetadata).connectorType === "embedded"
    ) as WalletWithMetadata | undefined;

    // if (!linkedAccount) {
    //   return undefined;
    // }

    // const wallet = wallets.find((w) => w.address === linkedAccount?.address);
    // console.log("wallet zzzz", wallet);

    // if (!wallet) {
    //   return undefined;
    // }

    // // @ts-expect-error
    // wallet.isDelegated = linkedAccount.delegated;

    // return wallet as ConnectedStandardSolanaWallet & { isDelegated: boolean };
    return linkedAccount;
  }, [user, wallets]);

  return {
    wallet: gameWallet,
    user,
    // isDelegated,
    ...rest,
  } as PrivyInterface & {
    wallet: WalletWithMetadata | undefined;
  };
}
