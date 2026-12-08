"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, CalendarDays, Swords, Trophy, Coins, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Identicon } from "@/components/identicon";
import { PlayerLink } from "@/components/player-link";
import { usePlayer } from "@/hooks/use-indexer";
import { formatUsdc, shortAddress, formatTimestamp } from "@/lib/format";

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: any;
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-lg bg-chess-navy p-4 flex items-center gap-3">
      <Icon className="h-5 w-5 text-primary shrink-0" />
      <div className="min-w-0">
        <div className="text-lg font-bold text-white leading-tight">{value}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const params = useParams();
  const router = useRouter();
  const address = params.address as string;
  const { data, error, isLoading } = usePlayer(address);

  if (isLoading) {
    return (
      <main className="container mx-auto px-4 py-6 max-w-4xl space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-40 w-full" />
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="container mx-auto px-4 py-6 max-w-4xl">
        <Card className="bg-chess-navy-light border-border">
          <CardContent className="py-16 text-center space-y-4">
            <Identicon address={address} size={64} className="mx-auto" />
            <p className="text-white font-semibold">{shortAddress(address, 8)}</p>
            <p className="text-muted-foreground text-sm">
              No games found for this player yet.
            </p>
            <Button onClick={() => router.push("/")}>Play a game</Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  const { stats, activity, recentGames } = data;

  return (
    <main className="container mx-auto px-4 py-6 max-w-4xl space-y-6">
      {/* Profile header */}
      <Card className="bg-chess-navy-light border-border">
        <CardContent className="py-6 flex flex-wrap items-center gap-4">
          <Identicon address={address} size={72} />
          <div className="flex-1 min-w-0">
            <h1 className="text-white text-2xl font-bold truncate">{shortAddress(address, 8)}</h1>
            <p className="text-muted-foreground text-xs font-mono break-all">{address}</p>
            <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
              {activity.firstGameAt && (
                <span className="flex items-center gap-1">
                  <CalendarDays className="h-3.5 w-3.5" /> playing since{" "}
                  {formatTimestamp(activity.firstGameAt)}
                </span>
              )}
            </div>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold text-chess-orange">{stats.eloRating}</div>
            <div className="text-xs text-muted-foreground">
              rating · peak {stats.peakRating}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard icon={Swords} label="Games" value={stats.totalGames} />
        <StatCard
          icon={Trophy}
          label="Record (W-L-D)"
          value={`${stats.wins}-${stats.losses}-${stats.draws}`}
        />
        <StatCard icon={TrendingUp} label="Win rate" value={`${(stats.winRate * 100).toFixed(1)}%`} />
        <StatCard
          icon={Coins}
          label="Net earnings"
          value={formatUsdc(BigInt(stats.netEarnings))}
        />
      </div>

      {/* Recent games */}
      <Card className="bg-chess-navy-light border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-base">Recent games</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground border-b border-border">
                  <th className="py-2 pr-4 font-medium">Game</th>
                  <th className="py-2 pr-4 font-medium">Color</th>
                  <th className="py-2 pr-4 font-medium">Opponent</th>
                  <th className="py-2 pr-4 font-medium">Result</th>
                  <th className="py-2 pr-4 font-medium">Stake</th>
                  <th className="py-2 pr-4 font-medium">Moves</th>
                  <th className="py-2 pr-4 font-medium">Date</th>
                  <th className="py-2 font-medium text-right">View</th>
                </tr>
              </thead>
              <tbody>
                {recentGames.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-muted-foreground">
                      No games yet.
                    </td>
                  </tr>
                )}
                {recentGames.map((g) => (
                  <tr key={g.gameId} className="border-b border-border/50 hover:bg-chess-hover/50">
                    <td className="py-2.5 pr-4 font-mono text-xs">#{g.gameId}</td>
                    <td className="py-2.5 pr-4">{g.playerColor}</td>
                    <td className="py-2.5 pr-4">
                      {g.opponent ? (
                        <PlayerLink address={g.opponent} showAvatar={false} />
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-4">
                      <Badge
                        variant={
                          g.result === "won"
                            ? "default"
                            : g.result === "lost"
                              ? "destructive"
                              : g.result === "draw"
                                ? "secondary"
                                : "outline"
                        }
                      >
                        {g.result}
                      </Badge>
                    </td>
                    <td className="py-2.5 pr-4 whitespace-nowrap">{formatUsdc(g.entryFee)}</td>
                    <td className="py-2.5 pr-4">{g.moveCount}</td>
                    <td className="py-2.5 pr-4 text-xs text-muted-foreground whitespace-nowrap">
                      {formatTimestamp(g.createdAt)}
                    </td>
                    <td className="py-2.5 text-right">
                      <Link href={`/game/${g.gameId}`}>
                        <Button size="sm" variant="ghost">
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    </td>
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
