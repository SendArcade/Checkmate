"use client";

import { ConnectWalletButton } from "@/components/connect-wallet-button";
import Image from "next/image";
import Link from "next/link";

export function Header() {
  return (
    <header className="bg-chess-header border-b border-border px-4 py-3 h-16">
      <div className="container mx-auto h-full flex items-center justify-between">
        <div className="flex items-center space-x-8">
          <Link href="/">
            <div className="flex items-center space-x-2">
              <div className="rounded-full flex items-center justify-center overflow-hidden">
                <Image src="/logo.jpg" alt="Checkmate" width={40} height={40} />
              </div>
              <span className="text-white font-bold text-xl">CheckMate</span>
            </div>
          </Link>

          {/* <nav className="hidden md:flex items-center space-x-6">
            <Button variant="ghost" className="text-muted-foreground hover:text-foreground">
              HOME
            </Button>
            <Button variant="ghost" className="text-muted-foreground hover:text-foreground">
              PLAY
            </Button>
            <Button variant="ghost" className="text-muted-foreground hover:text-foreground">
              LEARN
            </Button>
            <Button variant="ghost" className="text-muted-foreground hover:text-foreground">
              CONNECT
            </Button>
            <Button variant="ghost" className="text-muted-foreground hover:text-foreground">
              TODAY
            </Button>
            <Button variant="ghost" className="text-muted-foreground hover:text-foreground">
              MORE
            </Button>
          </nav> */}
        </div>

        {/* <div className="flex items-center space-x-4">
          <Button variant="ghost" size="icon" className="relative">
            <BellIcon className="h-5 w-5" />
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
              1
            </span>
          </Button>
          <Button variant="ghost" size="icon" className="bg-chess-green hover:bg-chess-green-dark">
            <User className="h-5 w-5" />
          </Button>
          
        </div> */}
        <ConnectWalletButton />
      </div>
    </header>
  );
}
