"use client";

import { ConnectWalletButton } from "@/components/connect-wallet-button";
import Image from "next/image";
import Link from "next/link";
import { Swords, Trophy, LayoutGrid } from "lucide-react";

export function Header() {
  return (
    <header className="bg-chess-header border-b border-border px-4 h-16 sticky top-0 z-50">
      <div className="container mx-auto h-full flex items-center justify-between gap-6">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2">
            <div className="rounded-full flex items-center justify-center overflow-hidden">
              <Image src="/logo.jpg" alt="Onchain Chess" width={36} height={36} />
            </div>
            <span className="text-white font-bold text-xl hidden sm:block">
              Onchain<span className="text-primary">Chess</span>
            </span>
          </Link>
          <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
            <Link
              href="/"
              className="flex items-center gap-1.5 px-3 py-2 rounded-md text-muted-foreground hover:text-white hover:bg-chess-hover"
            >
              <Swords className="h-4 w-4" /> Play
            </Link>
            <Link
              href="/games"
              className="flex items-center gap-1.5 px-3 py-2 rounded-md text-muted-foreground hover:text-white hover:bg-chess-hover"
            >
              <LayoutGrid className="h-4 w-4" /> Games
            </Link>
            <Link
              href="/leaderboard"
              className="flex items-center gap-1.5 px-3 py-2 rounded-md text-muted-foreground hover:text-white hover:bg-chess-hover"
            >
              <Trophy className="h-4 w-4" /> Leaderboard
            </Link>
          </nav>
        </div>
        <ConnectWalletButton />
      </div>
    </header>
  );
}
