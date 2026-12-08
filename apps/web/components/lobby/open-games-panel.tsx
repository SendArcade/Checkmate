"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { LogIn, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PlayerLink } from "@/components/player-link";
import { useGamesApi } from "@/hooks/use-indexer";
import { useSdk } from "@/hooks/use-sdk";
import { useWallet } from "@/hooks/use-game-wallet";
import { formatUsdc } from "@/lib/format";

export function OpenGamesPanel() {
  const router = useRouter();
  const { sdk } = useSdk();
  const { authenticated, wallet, login } = useWallet();
  const { data, isLoading, refetch } = useGamesApi(
    { limit: 20, sort: "created_at", order: "desc" },
    5000
  );
  const open = (data?.games ?? []).filter((g) => g.state === "WaitingForPlayer").slice(0, 5);
  const [joining, setJoining] = useState<string | null>(null);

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
      refetch();
      router.push(`/game/${gameId}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to join game");
    } finally {
      setJoining(null);
    }
  };

  return (
    <Card className="bg-chess-navy-light border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-white text-base">Open challenges</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        {isLoading &&
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        {!isLoading && open.length === 0 && (
          <p className="text-sm text-muted-foreground py-4 text-center">
            No open challenges — create one with Play.
          </p>
        )}
        {open.map((g) => (
          <div
            key={g.gameId}
            className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 hover:bg-chess-hover"
          >
            <div className="min-w-0 text-sm">
              <PlayerLink address={g.creator} showAvatar={false} />
              <span className="text-xs text-muted-foreground ml-2">
                stakes {formatUsdc(g.entryFee)}
              </span>
            </div>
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
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
