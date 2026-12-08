"use client";

import { useState } from "react";
import { Trophy } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlayerLink } from "@/components/player-link";
import { useLeaderboard } from "@/hooks/use-indexer";
import type { LeaderboardFilters } from "@/lib/api";

const METRICS: { id: NonNullable<LeaderboardFilters["metric"]>; label: string; suffix: string }[] = [
  { id: "elo", label: "Rating", suffix: "" },
  { id: "wins", label: "Wins", suffix: "" },
  { id: "earnings", label: "Earnings", suffix: " USDC" },
  { id: "totalGames", label: "Games played", suffix: "" },
];

export default function LeaderboardPage() {
  const [metric, setMetric] = useState<NonNullable<LeaderboardFilters["metric"]>>("elo");
  const { data, isLoading } = useLeaderboard({ metric, period: "all", limit: 50 }, 30000);

  const activeMetric = METRICS.find((m) => m.id === metric)!;

  return (
    <main className="container mx-auto px-4 py-6 max-w-3xl">
      <Card className="bg-chess-navy-light border-border">
        <CardHeader className="gap-4">
          <CardTitle className="text-white text-xl flex items-center gap-2">
            <Trophy className="h-5 w-5 text-chess-orange" /> Leaderboard
          </CardTitle>
          <Tabs value={metric} onValueChange={(v) => setMetric(v as any)}>
            <TabsList className="bg-chess-navy-lighter">
              {METRICS.map((m) => (
                <TabsTrigger key={m.id} value={m.id}>
                  {m.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground border-b border-border">
                  <th className="py-2 pr-4 font-medium w-12">Rank</th>
                  <th className="py-2 pr-4 font-medium">Player</th>
                  <th className="py-2 pr-4 font-medium text-right">{activeMetric.label}</th>
                  <th className="py-2 pr-4 font-medium text-right">Games</th>
                  <th className="py-2 font-medium text-right">Win rate</th>
                </tr>
              </thead>
              <tbody>
                {isLoading &&
                  Array.from({ length: 10 }).map((_, i) => (
                    <tr key={i} className="border-b border-border/50">
                      <td className="py-3 pr-4"><Skeleton className="h-4 w-6" /></td>
                      <td className="py-3 pr-4"><Skeleton className="h-4 w-40" /></td>
                      <td className="py-3 pr-4"><Skeleton className="h-4 w-16 ml-auto" /></td>
                      <td className="py-3 pr-4"><Skeleton className="h-4 w-10 ml-auto" /></td>
                      <td className="py-3"><Skeleton className="h-4 w-12 ml-auto" /></td>
                    </tr>
                  ))}
                {!isLoading && (data?.leaderboard.length ?? 0) === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-muted-foreground">
                      No players yet — play a game to get on the board.
                    </td>
                  </tr>
                )}
                {data?.leaderboard.map((entry) => (
                  <tr key={entry.pubkey} className="border-b border-border/50 hover:bg-chess-hover/50">
                    <td className="py-3 pr-4 font-bold text-muted-foreground">
                      {entry.rank <= 3 ? (
                        <span className={entry.rank === 1 ? "text-chess-orange" : "text-white"}>
                          {entry.rank === 1 ? "🥇" : entry.rank === 2 ? "🥈" : "🥉"}
                        </span>
                      ) : (
                        entry.rank
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <PlayerLink address={entry.pubkey} />
                    </td>
                    <td className="py-3 pr-4 text-right font-semibold text-chess-orange">
                      {metric === "elo"
                        ? Math.round(entry.value)
                        : metric === "earnings"
                          ? `${(entry.value / 1e6).toFixed(2)} USDC`
                          : entry.value}
                    </td>
                    <td className="py-3 pr-4 text-right">{entry.totalGames}</td>
                    <td className="py-3 text-right">{(entry.winRate * 100).toFixed(0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
