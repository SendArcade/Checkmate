"use client";

import { Button } from "@/components/ui/button";
import {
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
import { truncateWallet } from "@/lib/utils";
import { useBalance, useSplBalance } from "@/hooks/use-balance";
import Link from "next/link";
import { USDC } from "@/lib/common";
import { useState } from "react";
import { WalletConnectButton } from "@/components/wallet-connect-button";
import { useRpc, useSelectedWalletAccount } from "@/components/solana-provider";
import { airdropFactory, lamports } from "@solana/kit";

export function Header() {
  const { isConnected, gameWallet } = useGameWallet();
  const { disconnect } = useSelectedWalletAccount();
  const { rpc, rpcSubscriptions } = useRpc();

  const { data: balance = 0, refetch: refreshBalance } = useBalance(
    gameWallet?.address
  );
  const { data: splBalance } = useSplBalance(gameWallet?.address, USDC.address);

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
      if (!gameWallet || !gameWallet.address) {
        console.error("Game wallet is not connected");
        return;
      }
      setAirdropping(true);

      await airdropFactory({ rpc, rpcSubscriptions })({
        recipientAddress: gameWallet.address,
        lamports: lamports(1_000_000_000n), // 1 SOL
        commitment: "confirmed",
      });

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
            {isConnected && balance < 0.1 && (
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
              <WalletConnectButton />
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-gradient-to-br from-green-400 to-blue-500 rounded-full flex items-center justify-center">
                      <User className="w-3 h-3 text-white" />
                    </div>
                    <span className="font-mono text-sm">
                      {isConnected && gameWallet?.address
                        ? truncateWallet(
                            gameWallet?.address.toString(),
                            8,
                            true
                          )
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
                        {gameWallet?.address
                          ? truncateWallet(
                              gameWallet?.address.toString(),
                              8,
                              true
                            )
                          : "Not connected"}
                      </p>

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          if (gameWallet?.address) {
                            handleCopyAddress(gameWallet.address);
                          }
                        }}
                        className="h-5 w-5 p-0"
                      >
                        {copiedAddress === gameWallet?.address ? (
                          <CheckCircle className="w-3 h-3 text-green-600" />
                        ) : (
                          <CopyIcon className="w-3 h-3" />
                        )}
                      </Button>
                      <a
                        href={`https://solscan.io/account/${
                          gameWallet?.address ?? ""
                        }?cluster=devnet`}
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
