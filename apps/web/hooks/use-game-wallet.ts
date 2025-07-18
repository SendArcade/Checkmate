"use client";

import {
  useWallet,
  type WalletContextState,
} from "@solana/wallet-adapter-react";
import { Keypair, PublicKey } from "@solana/web3.js";
import { useEffect, useState, useCallback } from "react";
import bs58 from "bs58";
import { useBalance } from "./use-balance";

interface GameWallet {
  publicKey: string;
  privateKey: string;
}

interface UseGameWalletReturn extends WalletContextState {
  gameWallet: GameWallet | null;
  isFirstTime: boolean;
  balance: number;
  isLowBalance: boolean;
  isLoading: boolean;
  refreshBalance: () => Promise<number | undefined>;
  createGameWallet: (key: string) => GameWallet;
}

const GAME_WALLET_KEY = "solana_game_wallet";

export function useGameWallet(): UseGameWalletReturn {
  const { publicKey, connected, ...rest } = useWallet();

  const [gameWallet, setGameWallet] = useState<GameWallet | null>(null);
  const [isFirstTime, setIsFirstTime] = useState(false);
  console.log("useGameWallet - publicKey:", isFirstTime);
  const [isLoading, setIsLoading] = useState(false);

  const { data: balance, refetch: refreshBalance } = useBalance(
    gameWallet?.publicKey
  );

  const isLowBalance = balance ? balance < 0.1 : false;

  // Create a new game wallet keypair
  const createGameWallet = useCallback((key: string): GameWallet => {
    const keypair = Keypair.generate();
    const newGameWallet: GameWallet = {
      publicKey: keypair.publicKey.toString(),
      privateKey: bs58.encode(keypair.secretKey),
    };

    // Store in localStorage
    const walletKey = `${GAME_WALLET_KEY}_${key.toString()}`;
    localStorage.setItem(walletKey, JSON.stringify(newGameWallet));
    setGameWallet(newGameWallet);
    setIsFirstTime(true);

    return newGameWallet;
  }, []);

  // Load existing game wallet or create new one
  useEffect(() => {
    if (!connected || !publicKey) {
      setGameWallet(null);
      setIsFirstTime(false);
      return;
    }

    const walletKey = `${GAME_WALLET_KEY}_${publicKey.toString()}`;
    const storedWallet = localStorage.getItem(walletKey);

    async function checkWallet(
      storedWallet: string,
      connectedWallet: PublicKey
    ) {
      try {
        const parsedWallet: GameWallet = JSON.parse(storedWallet);
        setGameWallet(parsedWallet);
        setIsFirstTime(false);
      } catch (error) {
        console.error("Error parsing stored wallet:", error);
        createGameWallet(connectedWallet.toBase58());
      }
    }

    if (storedWallet) {
      checkWallet(storedWallet, publicKey);
    } else {
      createGameWallet(publicKey.toBase58());
    }
  }, [connected, publicKey?.toBase58()]);

  useEffect(() => {
    if (gameWallet && publicKey) {
      const walletKey = `${GAME_WALLET_KEY}_${publicKey.toString()}`;
      localStorage.setItem(walletKey, JSON.stringify(gameWallet));
    }
  }, [gameWallet, publicKey]);

  return {
    gameWallet,
    isFirstTime,
    isLowBalance,
    isLoading,
    balance: balance || 0,
    refreshBalance,
    createGameWallet,
    publicKey,
    connected,
    ...rest,
  };
}
