"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { WalletConnectButton } from "@/components/wallet-connect-button";
import { useGameWallet } from "@/hooks/use-game-wallet";
import { truncateWallet } from "@/lib/utils";
import { useSelectedWalletAccount } from "@/components/solana-provider";

export default function WalletButton() {
  const { gameWallet } = useGameWallet();
  const { disconnect } = useSelectedWalletAccount();
  const [copied, setCopied] = useState(false);

  const handleCopyAddress = async () => {
    if (gameWallet?.address) {
      await navigator.clipboard.writeText(gameWallet.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!gameWallet?.address) {
    return <WalletConnectButton />;
  }

  if (!gameWallet) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold py-3 px-6 rounded-lg shadow-lg transform transition hover:scale-105">
        {copied ? "Copied" : truncateWallet(gameWallet.address, 8, true)}
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={handleCopyAddress}>Copy</DropdownMenuItem>
        <DropdownMenuItem onClick={disconnect}>Disconnect</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
