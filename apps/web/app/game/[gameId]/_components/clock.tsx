"use client";

import { useEffect, useState } from "react";
import { PlayerColor, type GameAccount } from "@checkmate/sdk";
import { getClockState } from "@/lib/clock";
import { formatClock } from "@/lib/format";
import { cn } from "@/lib/utils";

export function useNow(intervalMs = 250): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export function Clock({
  game,
  color,
  className,
}: {
  game: GameAccount;
  color: PlayerColor;
  className?: string;
}) {
  const now = useNow();
  const { whiteMs, blackMs, active } = getClockState(game, now);
  const ms = color === PlayerColor.White ? whiteMs : blackMs;

  if (ms === null) {
    return (
      <span className={cn("font-mono text-lg tabular-nums text-muted-foreground", className)}>
        ∞
      </span>
    );
  }

  const isLow = ms < 20_000 && active === color;
  return (
    <span
      className={cn(
        "font-mono text-lg tabular-nums px-2 py-0.5 rounded",
        isLow ? "text-red-500 bg-red-500/10 animate-pulse" : "text-white bg-chess-navy",
        active === color && "ring-1 ring-primary/50",
        className
      )}
    >
      {formatClock(ms)}
    </span>
  );
}
