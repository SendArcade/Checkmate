"use client";

import { Button } from "@/components/ui/button";
import { Wallet, ChevronDown, LogOut, User } from "lucide-react";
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
import { useBalance } from "@/hooks/use-balance";
import Link from "next/link";

export function Header() {
  const { connected, disconnect, gameWallet } = useGameWallet();
  const isConnected = connected && !!gameWallet?.publicKey;
  const { setVisible } = useWalletModal();
  const { data: balance } = useBalance(gameWallet?.publicKey);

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
                    <p className="text-sm font-medium mb-1">Connected Wallet</p>
                    <p className="text-xs text-muted-foreground font-mono mb-1">
                      {truncateWallet(gameWallet.publicKey, 8, true)}
                    </p>
                    <p className="text-xs text-muted-foreground font-mono">
                      {balance} SOL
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
