"use client";

import Link from "next/link";
import { Trophy } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PlayerLink } from "@/components/player-link";
import { useLeaderboard } from "@/hooks/use-indexer";

export function LeaderboardPanel() {
  const { data, isLoading } = useLeaderboard({ metric: "elo", period: "all", limit: 5 }, 30000);

  return (
    <Card className="bg-chess-navy-light border-border">
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <CardTitle className="text-white text-base flex items-center gap-2">
          <Trophy className="h-4 w-4 text-chess-orange" /> Top players
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        {isLoading &&
          Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        {data?.leaderboard.map((entry) => (
          <div
            key={entry.pubkey}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-chess-hover"
          >
            <span className="w-5 text-center text-xs font-bold text-muted-foreground">
              {entry.rank}
            </span>
            <PlayerLink address={entry.pubkey} size={20} className="flex-1" />
            <span className="text-sm font-semibold text-chess-orange">
              {Math.round(entry.value)}
            </span>
          </div>
        ))}
        {!isLoading && (data?.leaderboard.length ?? 0) === 0 && (
          <p className="text-sm text-muted-foreground py-4 text-center">
            No rated games yet.
          </p>
        )}
        <div className="pt-1 text-right">
          <Link href="/leaderboard" className="text-xs text-primary hover:underline">
            Full leaderboard →
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
