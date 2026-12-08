"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Eye, LogIn, Loader2, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlayerLink } from "@/components/player-link";
import { useGamesApi } from "@/hooks/use-indexer";
import { useSdk } from "@/hooks/use-sdk";
import { useWallet } from "@/hooks/use-game-wallet";
import { formatUsdc, statusLabel, resultLabel, formatTimestamp } from "@/lib/format";
import type { Game } from "@/lib/api";

const TABS = [
  { id: "all", label: "All", filter: null },
  { id: "live", label: "Live", filter: "InProgress" },
  { id: "open", label: "Open", filter: "WaitingForPlayer" },
  { id: "finished", label: "Finished", filter: "Finished" },
] as const;

function statusVariant(state: string): "default" | "secondary" | "destructive" | "outline" {
  switch (state) {
    case "InProgress":
      return "default";
    case "WaitingForPlayer":
      return "secondary";
    case "Finished":
      return "outline";
    default:
      return "destructive";
  }
}

export default function GamesPage() {
  const router = useRouter();
  const { sdk } = useSdk();
  const { authenticated, wallet, login } = useWallet();

  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [joining, setJoining] = useState<string | null>(null);

  const { data, isLoading } = useGamesApi(
    { limit: 25, page, sort: "created_at", order: "desc" },
    8000
  );

  const games = useMemo(() => {
    let list = data?.games ?? [];
    const activeFilter = TABS.find((t) => t.id === tab)?.filter;
    if (activeFilter) list = list.filter((g) => g.state === activeFilter);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (g) =>
          g.creator.toLowerCase().includes(q) ||
          (g.opponent ?? "").toLowerCase().includes(q) ||
          g.gameId.includes(q)
      );
    }
    return list;
  }, [data, tab, search]);

  const join = async (gameId: string) => {
    if (!authenticated || !wallet) {
      login();
      return;
    }
    setJoining(gameId);
    try {
      const res = await sdk.joinGame(Number(gameId));
      if (!res.success) throw new Error(res.error || "Failed to join");
      toast.success(`Joined game #${gameId}`);
      router.push(`/game/${gameId}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to join game");
    } finally {
      setJoining(null);
    }
  };

  return (
    <main className="container mx-auto px-4 py-6">
      <Card className="bg-chess-navy-light border-border">
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-white text-xl">Games</CardTitle>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by player or game id…"
                className="pl-8 bg-chess-navy-lighter border-border"
              />
            </div>
          </div>
          <Tabs value={tab} onValueChange={(v) => { setTab(v as any); setPage(0); }}>
            <TabsList className="bg-chess-navy-lighter">
              {TABS.map((t) => (
                <TabsTrigger key={t.id} value={t.id}>
                  {t.label}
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
                  <th className="py-2 pr-4 font-medium">Game</th>
                  <th className="py-2 pr-4 font-medium">White</th>
                  <th className="py-2 pr-4 font-medium">Black</th>
                  <th className="py-2 pr-4 font-medium">Stake</th>
                  <th className="py-2 pr-4 font-medium">Moves</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-4 font-medium">Result</th>
                  <th className="py-2 pr-4 font-medium">Created</th>
                  <th className="py-2 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {isLoading &&
                  Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i} className="border-b border-border/50">
                      {Array.from({ length: 9 }).map((__, j) => (
                        <td key={j} className="py-2.5 pr-4">
                          <Skeleton className="h-4 w-20" />
                        </td>
                      ))}
                    </tr>
                  ))}
                {!isLoading && games.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-muted-foreground">
                      No games found.
                    </td>
                  </tr>
                )}
                {games.map((g: Game) => (
                  <tr key={g.gameId} className="border-b border-border/50 hover:bg-chess-hover/50">
                    <td className="py-2.5 pr-4 font-mono text-xs">#{g.gameId}</td>
                    <td className="py-2.5 pr-4">
                      <PlayerLink address={g.creator} showAvatar={false} />
                    </td>
                    <td className="py-2.5 pr-4">
                      {g.opponent ? (
                        <PlayerLink address={g.opponent} showAvatar={false} />
                      ) : (
                        <span className="text-muted-foreground text-xs">waiting…</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-4 whitespace-nowrap">{formatUsdc(g.entryFee)}</td>
                    <td className="py-2.5 pr-4">{g.moves}</td>
                    <td className="py-2.5 pr-4">
                      <Badge variant={statusVariant(g.state)}>{statusLabel(g.state as any)}</Badge>
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-muted-foreground">
                      {g.state === "Finished" ? resultLabel(g.state as any, g.gameResult as any, g.winner) : "—"}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-muted-foreground whitespace-nowrap">
                      {formatTimestamp(g.createdAt)}
                    </td>
                    <td className="py-2.5 text-right">
                      {g.state === "WaitingForPlayer" ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={joining === g.gameId}
                          onClick={() => join(g.gameId)}
                        >
                          {joining === g.gameId ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <>
                              <LogIn className="h-3.5 w-3.5 mr-1" /> Join
                            </>
                          )}
                        </Button>
                      ) : (
                        <Link href={`/game/${g.gameId}`}>
                          <Button size="sm" variant="ghost">
                            <Eye className="h-3.5 w-3.5 mr-1" /> View
                          </Button>
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between pt-4">
            <span className="text-xs text-muted-foreground">
              {data ? `${data.total} games total` : ""}
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={!data || data.games.length < 25}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
