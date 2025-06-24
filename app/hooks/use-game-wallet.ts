"use client";

import {
  useWallet,
  type WalletContextState,
  useConnection,
} from "@solana/wallet-adapter-react";
import { Keypair, LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { useEffect, useState, useCallback } from "react";
import bs58 from "bs58";

interface GameWallet {
  publicKey: string;
  privateKey: string;
  balance: number;
}

interface UseGameWalletReturn extends WalletContextState {
  gameWallet: GameWallet | null;
  isFirstTime: boolean;
  isLowBalance: boolean;
  isLoading: boolean;
  refreshBalance: () => Promise<void>;
  createGameWallet: (key: string) => GameWallet;
  checkBalance: () => Promise<number>;
}

const MINIMUM_SOL_BALANCE = 0.5;
const GAME_WALLET_KEY = "solana_game_wallet";

export function useGameWallet(): UseGameWalletReturn {
  const { publicKey, connected, ...rest } = useWallet();
  const { connection } = useConnection();

  const [gameWallet, setGameWallet] = useState<GameWallet | null>(null);
  const [isFirstTime, setIsFirstTime] = useState(false);
  const [isLowBalance, setIsLowBalance] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Create a new game wallet keypair
  const createGameWallet = useCallback((key: string): GameWallet => {
    const keypair = Keypair.generate();
    const newGameWallet: GameWallet = {
      publicKey: keypair.publicKey.toString(),
      privateKey: bs58.encode(keypair.secretKey),
      balance: 0,
    };

    // Store in localStorage
    const walletKey = `${GAME_WALLET_KEY}_${key.toString()}`;
    localStorage.setItem(walletKey, JSON.stringify(newGameWallet));
    setGameWallet(newGameWallet);
    setIsFirstTime(true);

    return newGameWallet;
  }, []);

  // Check balance of game wallet
  const checkBalance = useCallback(async (): Promise<number> => {
    if (!gameWallet || !connection) return 0;

    try {
      const publicKey = new PublicKey(gameWallet.publicKey);
      const balance = await connection.getBalance(publicKey);
      const solBalance = balance / LAMPORTS_PER_SOL;

      setGameWallet((prev) => (prev ? { ...prev, balance: solBalance } : null));
      return solBalance;
    } catch (error) {
      console.error("Error checking balance:", error);
      return 0;
    }
  }, [gameWallet, connection]);

  // Refresh balance and update state
  const refreshBalance = useCallback(async (): Promise<void> => {
    if (!gameWallet) return;

    setIsLoading(true);
    try {
      console.log("check balance");
      const balance = 0; //await checkBalance();
      setIsLowBalance(balance < MINIMUM_SOL_BALANCE);
    } catch (error) {
      console.error("Error refreshing balance:", error);
    } finally {
      setIsLoading(false);
    }
  }, [gameWallet, checkBalance]);

  // Load existing game wallet or create new one
  useEffect(() => {
    if (!connected || !publicKey) {
      setGameWallet(null);
      setIsFirstTime(false);
      setIsLowBalance(false);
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

        setIsLoading(true);
        try {
          let solBalance = 0;
          try {
            const publicKey = new PublicKey(parsedWallet.publicKey);
            const balance = await connection.getBalance(publicKey);
            solBalance = balance / LAMPORTS_PER_SOL;

            setGameWallet((prev) =>
              prev ? { ...prev, balance: solBalance } : null
            );
          } catch (error) {
            console.error("Error checking balance:", error);
            solBalance = 0;
          }

          setIsLowBalance(solBalance < MINIMUM_SOL_BALANCE);
        } catch (error) {
          console.error("Error refreshing balance:", error);
        } finally {
          setIsLoading(false);
        }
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
  }, [connected, publicKey, createGameWallet, setIsLowBalance, setIsLoading]);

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
    refreshBalance,
    createGameWallet,
    checkBalance,
    publicKey,
    connected,
    ...rest,
  };
}
