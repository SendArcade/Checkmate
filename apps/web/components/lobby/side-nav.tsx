"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Play,
  Swords,
  Trophy,
  User,
  Gamepad2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useWallet } from "@/hooks/use-game-wallet";

const NAV_ITEMS = [
  { href: "/", label: "Play", icon: Play },
  { href: "/games", label: "Games", icon: Swords },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
];

export function SideNav() {
  const pathname = usePathname();
  const { wallet } = useWallet();

  return (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-chess-active text-white"
                : "text-muted-foreground hover:bg-chess-hover hover:text-white"
            )}
          >
            <item.icon className="h-5 w-5" />
            {item.label}
          </Link>
        );
      })}
      {wallet?.address && (
        <Link
          href={`/u/${wallet.address}`}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
            pathname.startsWith("/u/")
              ? "bg-chess-active text-white"
              : "text-muted-foreground hover:bg-chess-hover hover:text-white"
          )}
        >
          <User className="h-5 w-5" />
          Profile
        </Link>
      )}
      <div className="mt-4 rounded-lg bg-chess-navy-light p-3 text-xs text-muted-foreground">
        <div className="flex items-center gap-2 text-white font-medium mb-1">
          <Gamepad2 className="h-4 w-4 text-primary" />
          100% on-chain
        </div>
        Every move is a Solana transaction. Rules, clocks and escrow are enforced
        by the Checkmate program — no server can cheat.
      </div>
    </nav>
  );
}
