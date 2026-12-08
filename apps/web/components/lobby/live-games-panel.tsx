"use client";

import Link from "next/link";
import { Eye } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PlayerLink } from "@/components/player-link";
import { useGamesApi } from "@/hooks/use-indexer";
import { formatUsdc, statusLabel } from "@/lib/format";

export function LiveGamesPanel() {
  const { data, isLoading } = useGamesApi(
    { limit: 20, sort: "created_at", order: "desc" },
    5000
  );
  const live = (data?.games ?? []).filter((g) => g.state === "InProgress").slice(0, 6);

  return (
    <Card className="bg-chess-navy-light border-border">
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <CardTitle className="text-white text-base">Live games</CardTitle>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
          {data?.total ?? 0} total
        </span>
      </CardHeader>
      <CardContent className="space-y-1">
        {isLoading &&
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        {!isLoading && live.length === 0 && (
          <p className="text-sm text-muted-foreground py-4 text-center">
            No live games right now — start one!
          </p>
        )}
        {live.map((g) => (
          <div
            key={g.gameId}
            className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 hover:bg-chess-hover"
          >
            <div className="flex items-center gap-1 min-w-0 text-sm">
              <PlayerLink address={g.creator} showAvatar={false} />
              <span className="text-muted-foreground text-xs">vs</span>
              {g.opponent ? (
                <PlayerLink address={g.opponent} showAvatar={false} />
              ) : (
                <span className="text-muted-foreground text-xs">…</span>
              )}
              <span className="text-xs text-muted-foreground ml-1">
                {g.moves} moves · {formatUsdc(g.poolAmount)}
              </span>
            </div>
            <Link
              href={`/game/${g.gameId}`}
              className="flex items-center gap-1 text-xs text-primary hover:underline shrink-0"
            >
              <Eye className="h-3.5 w-3.5" /> Watch
            </Link>
          </div>
        ))}
        <div className="pt-1 text-right">
          <Link href="/games" className="text-xs text-primary hover:underline">
            Browse all games →
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
