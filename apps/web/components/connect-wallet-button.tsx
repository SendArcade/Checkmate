"use client";

import { Button } from "@/components/ui/button";
import {
  ChevronDown,
  LogOut,
  User,
  CheckCircle,
  CopyIcon,
  ExternalLinkIcon,
  BellIcon,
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

export function ConnectWalletButton() {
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
     <div className="flex items-center gap-4">
            {!isConnected ? (
              <WalletConnectButton />
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="flex items-center gap-2">
                      <User className="w-3 h-3 text-white" />
                    <span className="text-sm">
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
                <DropdownMenuContent align="center" className="w-56">
                  <div className="px-2 py-1.5">
                    <p className="text-sm text-muted-foreground mb-1">
                      Connected Wallet
                    </p>
                    <div className="flex items-center gap-4 mb-2">
                      <p className="text-sm font-semibold">
                        {gameWallet?.address
                          ? truncateWallet(
                              gameWallet?.address.toString(),
                              8,
                              true
                            )
                          : "Not connected"}
                      </p>

                      <div className="flex items-center gap-2">
                        <Button
                        variant='ghost'
                        size="icon"
                        onClick={() => {
                          if (gameWallet?.address) {
                            handleCopyAddress(gameWallet.address);
                          }
                        }}
                        className="size-8 p-0"
                      >
                        {copiedAddress === gameWallet?.address ? (
                          <CheckCircle className="size-3" />
                        ) : (
                          <CopyIcon className="size-3" />
                        )}
                      </Button>
                      <a
                        href={`https://solscan.io/account/${
                          gameWallet?.address ?? ""
                        }?cluster=devnet`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 p-0"
                        >
                          <ExternalLinkIcon />
                        </Button>
                      </a>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {balance} SOL
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {splBalance} USDC
                    </p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={disconnect}
                    className="text-red-600"
                  >
                    <LogOut className="text-red-600 w-4 h-4 mr-2" />
                    Disconnect
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
  );
}
