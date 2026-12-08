"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Play, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useWallet } from "@/hooks/use-game-wallet";
import { useSdk } from "@/hooks/use-sdk";
import { findOrCreateGame } from "@/lib/matchmaking";
import {
  TIME_CONTROLS,
  STAKE_OPTIONS,
  type TimeControlPreset,
  type StakeOption,
} from "@/lib/time-controls";

const CATEGORIES = ["Bullet", "Blitz", "Rapid"] as const;

export function PlayPanel() {
  const router = useRouter();
  const { ready, authenticated, wallet, login } = useWallet();
  const { sdk } = useSdk();

  const [preset, setPreset] = useState<TimeControlPreset>(TIME_CONTROLS[3]!); // 3|2 blitz
  const [stake, setStake] = useState<StakeOption>(STAKE_OPTIONS[0]!); // free
  const [busy, setBusy] = useState(false);

  const handlePlay = async () => {
    if (!authenticated || !wallet) {
      login();
      return;
    }
    setBusy(true);
    try {
      toast.info(`Looking for a ${preset.label} game at ${stake.label}…`);
      const result = await findOrCreateGame(sdk, {
        preset,
        stakeUsdc: stake.usdc,
      });
      toast.success(
        result.joined
          ? `Joined game #${result.gameId}`
          : `Created game #${result.gameId} — waiting for an opponent`
      );
      router.push(`/game/${result.gameId}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to start game");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="bg-chess-navy-light border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-white text-lg">Play chess on-chain</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Time controls */}
        <div className="space-y-2">
          {CATEGORIES.map((category) => (
            <div key={category}>
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                {category}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {TIME_CONTROLS.filter((t) => t.category === category).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setPreset(t)}
                    className={cn(
                      "rounded-md px-2 py-2 text-sm font-semibold transition-colors",
                      preset.id === t.id
                        ? "bg-primary text-white"
                        : "bg-chess-navy-lighter text-muted-foreground hover:bg-chess-hover hover:text-white"
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Stake */}
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
            Stake (escrowed on-chain)
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {STAKE_OPTIONS.map((s) => (
              <button
                key={s.label}
                onClick={() => setStake(s)}
                className={cn(
                  "rounded-md px-1 py-2 text-xs font-semibold transition-colors",
                  stake.label === s.label
                    ? "bg-chess-orange text-white"
                    : "bg-chess-navy-lighter text-muted-foreground hover:bg-chess-hover hover:text-white"
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <Button
          onClick={handlePlay}
          disabled={busy || (ready && !authenticated && false)}
          className="w-full bg-primary hover:bg-chess-green-dark text-white text-lg font-bold py-6"
        >
          {busy ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin mr-2" /> Matching…
            </>
          ) : (
            <>
              <Play className="h-5 w-5 mr-2" /> Play {preset.label}
            </>
          )}
        </Button>
        <p className="text-xs text-muted-foreground text-center">
          {authenticated
            ? "Creates an on-chain game or joins an open one with the same time control & stake."
            : "Log in to play — an embedded Solana wallet is created for you."}
        </p>
      </CardContent>
    </Card>
  );
}
