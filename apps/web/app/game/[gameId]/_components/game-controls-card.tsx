"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Flag,
  Handshake,
  Check,
  X,
  LogIn,
  Ban,
  Coins,
  Copy,
  RotateCcw,
  Loader2,
} from "lucide-react";
import { GameStatus, PlayerColor, type GameAccount } from "@checkmate/sdk";
import { isSome } from "@solana/kit";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useSdk } from "@/hooks/use-sdk";
import { useWallet } from "@/hooks/use-game-wallet";
import { findOrCreateGame } from "@/lib/matchmaking";
import { getTimeControlPreset, presetToTimeControl, TIME_CONTROLS } from "@/lib/time-controls";
import { USDC } from "@/lib/common";
import { playerColorOf } from "./player-card";

interface Props {
  game: GameAccount;
  onAction: () => void;
}

export function GameControlsCard({ game, onAction }: Props) {
  const router = useRouter();
  const { sdk } = useSdk();
  const { authenticated, wallet, login } = useWallet();
  const [busy, setBusy] = useState<string | null>(null);

  const gameId = Number(game.gameId);
  const myAddress = wallet?.address ?? null;
  const myColor = playerColorOf(game, myAddress);
  const isPlayer = myColor !== null;
  const isCreator = myAddress === game.playerWhite;

  const run = async (action: string, fn: () => Promise<{ success: boolean; error?: string }>) => {
    setBusy(action);
    try {
      const res = await fn();
      if (!res.success) {
        toast.error(res.error || `Failed to ${action}`);
      } else {
        toast.success(`${action} confirmed on-chain`);
        onAction();
      }
    } catch (err: any) {
      toast.error(err?.message || `Failed to ${action}`);
    } finally {
      setBusy(null);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Game link copied");
    } catch {
      toast.error("Could not copy link");
    }
  };

  const rematch = async () => {
    if (!authenticated || !wallet) {
      login();
      return;
    }
    setBusy("rematch");
    try {
      const initial = isSome(game.totalTimeLimitWhite) ? game.totalTimeLimitWhite.value : null;
      const inc = isSome(game.timeIncrement) ? game.timeIncrement.value : null;
      const preset =
        TIME_CONTROLS.find((t) => t.initialTime === initial && t.increment === inc) ??
        TIME_CONTROLS[3]!;
      const stakeUsdc = Number(game.entryFee) / 10 ** USDC.decimals;
      const result = await findOrCreateGame(sdk, { preset, stakeUsdc });
      toast.success(`Rematch: game #${result.gameId}`);
      router.push(`/game/${result.gameId}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to start rematch");
    } finally {
      setBusy(null);
    }
  };

  const drawOfferedByOpponent =
    game.drawOfferPending &&
    isSome(game.drawOfferedBy) &&
    game.drawOfferedBy.value !== myColor;

  const canClaim =
    game.gameStatus === GameStatus.Finished &&
    isPlayer &&
    ((myColor === PlayerColor.White && !game.whiteClaimed) ||
      (myColor === PlayerColor.Black && !game.blackClaimed));

  return (
    <Card className="bg-chess-navy-light border-border">
      <CardHeader className="pb-2">
        <CardTitle className="text-white text-base">Game controls</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {game.gameStatus === GameStatus.WaitingForPlayer && !isCreator && (
          <Button
            className="bg-primary hover:bg-chess-green-dark text-white"
            disabled={busy !== null}
            onClick={() =>
              !authenticated || !wallet
                ? login()
                : run("Join game", () => sdk.joinGame(gameId))
            }
          >
            {busy === "Join game" ? (
              <Loader2 className="h-4 w-4 animate-spin mr-1" />
            ) : (
              <LogIn className="h-4 w-4 mr-1" />
            )}
            Join game
          </Button>
        )}

        {game.gameStatus === GameStatus.WaitingForPlayer && isCreator && (
          <Button
            variant="destructive"
            disabled={busy !== null}
            onClick={() => run("Cancel game", () => sdk.cancelGame(gameId))}
          >
            {busy === "Cancel game" ? (
              <Loader2 className="h-4 w-4 animate-spin mr-1" />
            ) : (
              <Ban className="h-4 w-4 mr-1" />
            )}
            Cancel game
          </Button>
        )}

        {game.gameStatus === GameStatus.InProgress && isPlayer && (
          <>
            <Button
              variant="destructive"
              disabled={busy !== null}
              onClick={() => run("Resign", () => sdk.forfeitGame(gameId))}
            >
              {busy === "Resign" ? (
                <Loader2 className="h-4 w-4 animate-spin mr-1" />
              ) : (
                <Flag className="h-4 w-4 mr-1" />
              )}
              Resign
            </Button>
            {game.allowDrawOffers &&
              (drawOfferedByOpponent ? (
                <>
                  <Button
                    variant="default"
                    className="bg-primary hover:bg-chess-green-dark text-white"
                    disabled={busy !== null}
                    onClick={() => run("Accept draw", () => sdk.acceptDraw(gameId))}
                  >
                    <Check className="h-4 w-4 mr-1" /> Accept draw
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={busy !== null}
                    onClick={() => run("Reject draw", () => sdk.rejectDraw(gameId))}
                  >
                    <X className="h-4 w-4 mr-1" /> Decline
                  </Button>
                </>
              ) : (
                <Button
                  variant="secondary"
                  disabled={busy !== null || game.drawOfferPending}
                  onClick={() => run("Offer draw", () => sdk.offerDraw(gameId))}
                >
                  {busy === "Offer draw" ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-1" />
                  ) : (
                    <Handshake className="h-4 w-4 mr-1" />
                  )}
                  {game.drawOfferPending ? "Draw offered…" : "Offer draw"}
                </Button>
              ))}
          </>
        )}

        {canClaim && (
          <Button
            className="bg-chess-orange hover:brightness-110 text-white"
            disabled={busy !== null}
            onClick={() => run("Claim winnings", () => sdk.claimWinnings(gameId))}
          >
            {busy === "Claim winnings" ? (
              <Loader2 className="h-4 w-4 animate-spin mr-1" />
            ) : (
              <Coins className="h-4 w-4 mr-1" />
            )}
            Claim winnings
          </Button>
        )}

        {game.gameStatus === GameStatus.Finished && (
          <Button
            variant="secondary"
            disabled={busy !== null}
            onClick={rematch}
          >
            {busy === "rematch" ? (
              <Loader2 className="h-4 w-4 animate-spin mr-1" />
            ) : (
              <RotateCcw className="h-4 w-4 mr-1" />
            )}
            Rematch
          </Button>
        )}

        <Button variant="ghost" onClick={copyLink}>
          <Copy className="h-4 w-4 mr-1" /> Share
        </Button>
      </CardContent>
    </Card>
  );
}
