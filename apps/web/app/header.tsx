"use client";

import { Button } from "@/components/ui/button";
import {
  Wallet,
  ChevronDown,
  LogOut,
  User,
  CheckCircle,
  CopyIcon,
  ExternalLinkIcon,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useGameWallet } from "@/hooks/use-game-wallet";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { truncateWallet } from "@/lib/utils";
import { useBalance, useSplBalance } from "@/hooks/use-balance";
import Link from "next/link";
import { USDC } from "@/lib/common";
import { useState } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";

export function Header() {
  const { connected, disconnect, gameWallet } = useGameWallet();
  const { connection } = useConnection();
  const isConnected = connected && !!gameWallet?.publicKey;
  const { setVisible } = useWalletModal();
  const { data: balance = 0, refetch: refreshBalance } = useBalance(
    gameWallet?.publicKey
  );
  const { data: splBalance } = useSplBalance(
    gameWallet?.publicKey,
    USDC.address
  );

  const [airdropping, setAirdropping] = useState(false);

  const [copiedAddress, setCopiedAddress] = useState<string | null>(null);

  const handleCopyAddress = (address: string) => {
    copyToClipboard(address);
    setCopiedAddress(address);
    setTimeout(() => setCopiedAddress(null), 2000);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  async function handleAirdrop() {
    try {
      if (!gameWallet || !gameWallet.publicKey) {
        console.error("Game wallet is not connected");
        return;
      }
      setAirdropping(true);
      const tx = await connection.requestAirdrop(
        new PublicKey(gameWallet.publicKey),
        1e9
      );
      const signature = await connection.confirmTransaction(tx, "processed");
      if (signature.value.err) {
        console.error("Airdrop failed:", signature.value.err);
      }
      console.log("Airdrop successful:", signature.value);
      await refreshBalance();
    } catch (error) {
      console.error("Error airdropping tokens:", error);
    } finally {
      setAirdropping(false);
    }
  }

  return (
    <header className="border-b bg-white">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link href="/">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">♔</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  Solana Chess
                </h1>
                <p className="text-xs text-gray-500">
                  Play • Compete • Win SOL
                </p>
              </div>
            </div>
          </Link>

          {/* Wallet Connection */}
          <div className="flex items-center gap-4">
            {connected && balance < 0.1 && (
              <Button
                size="sm"
                variant="link"
                onClick={handleAirdrop}
                disabled={airdropping}
              >
                {airdropping ? "Airdropping..." : "Airdrop 1 SOL"}
              </Button>
            )}
            <a
              target="_blank"
              href="https://faucet.circle.com/"
              rel="noopener noreferrer"
            >
              <Button size="sm" variant="link">
                Get USDC
              </Button>
            </a>
            {!isConnected ? (
              <Button
                onClick={() => setVisible(true)}
                className="flex items-center gap-2"
              >
                <Wallet className="w-4 h-4" />
                Connect Wallet
              </Button>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-gradient-to-br from-green-400 to-blue-500 rounded-full flex items-center justify-center">
                      <User className="w-3 h-3 text-white" />
                    </div>
                    <span className="font-mono text-sm">
                      {isConnected
                        ? truncateWallet(gameWallet.publicKey, 8, true)
                        : "Connected"}
                    </span>
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-2 py-1.5">
                    <p className="text-sm text-muted-foreground mb-1">
                      Connected Wallet
                    </p>
                    <div className="flex items-center gap-2 mb-2">
                      <p className="text-sm font-semibold">
                        {truncateWallet(gameWallet.publicKey, 8, true)}
                      </p>

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleCopyAddress(gameWallet.publicKey)}
                        className="h-5 w-5 p-0"
                      >
                        {copiedAddress === gameWallet.publicKey ? (
                          <CheckCircle className="w-3 h-3 text-green-600" />
                        ) : (
                          <CopyIcon className="w-3 h-3" />
                        )}
                      </Button>
                      <a
                        href={`https://solscan.io/account/${gameWallet.publicKey}?cluster=devnet`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-5 w-5 p-0"
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-5 w-5 p-0"
                        >
                          <ExternalLinkIcon />
                        </Button>
                      </a>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono">
                      {balance} SOL
                    </p>
                    <p className="text-xs text-muted-foreground font-mono">
                      {splBalance} USDC
                    </p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={disconnect}
                    className="text-red-600"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Disconnect
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
