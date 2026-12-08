"use client";

import ChessBoard from "./chess-board";
import { MoveList } from "./move-list";
import { PlayerCard, playerColorOf } from "./player-card";
import { GameControlsCard } from "./game-controls-card";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import { useGame } from "@/hooks/use-game";
import { useMoves } from "@/hooks/use-moves";
import { useWallet } from "@/hooks/use-game-wallet";

import { GameStatus, PlayerColor } from "@/lib/sdk";
import { isSome } from "@solana/kit";

import { formatUsdc, resultLabel, statusLabel } from "@/lib/format";
import { timeControlLabel } from "@/lib/time-controls";

import { useRouter } from "next/navigation";

interface GameDetailViewProps {
  gameId: string;
}

function GameLoadingState() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="text-white text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
        <p className="text-xl">Loading game…</p>
      </div>
    </div>
  );
}

export default function GameDetailView({ gameId }: GameDetailViewProps) {
  const router = useRouter();
  const { data: game, refetch, isLoading, error } = useGame(gameId);
  const { moves } = useMoves(gameId);
  const { wallet } = useWallet();

  if (isLoading) return <GameLoadingState />;

  if (error) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-white text-center">
          <p className="text-xl mb-4 text-destructive">{String(error)}</p>
          <Button onClick={() => router.push("/")}>Back to lobby</Button>
        </div>
      </div>
    );
  }

  if (!game) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <p className="text-xl mb-4">Game not found</p>
          <Button onClick={() => router.push("/")}>Back to lobby</Button>
        </div>
      </div>
    );
  }

  const myAddress = wallet?.address ?? null;
  const myColor = playerColorOf(game, myAddress);
  const isPlayer = myColor !== null;

  // orient the room so the opponent sits on top
  const topColor = myColor === PlayerColor.Black ? PlayerColor.White : PlayerColor.Black;
  const bottomColor = myColor === PlayerColor.Black ? PlayerColor.Black : PlayerColor.White;

  const topAddress =
    topColor === PlayerColor.White
      ? game.playerWhite
      : isSome(game.playerBlack)
        ? game.playerBlack.value
        : null;
  const bottomAddress =
    bottomColor === PlayerColor.White
      ? game.playerWhite
      : isSome(game.playerBlack)
        ? game.playerBlack.value
        : null;

  const finished =
    game.gameStatus === GameStatus.Finished ||
    game.gameStatus === GameStatus.Cancelled ||
    game.gameStatus === GameStatus.TimedOut ||
    game.gameStatus === GameStatus.Disputed;

  const resultText = finished
    ? resultLabel(
        game.gameStatus,
        game.gameResult,
        isSome(game.winner) ? game.winner.value : null
      )
    : undefined;

  const handleMoveComplete = (success: boolean) => {
    if (success) refetch();
  };

  return (
    <div className="container mx-auto py-6 px-4">
      {/* Game header */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <h1 className="text-white text-xl font-bold">Game #{game.gameId.toString()}</h1>
        <Badge variant={game.gameStatus === GameStatus.InProgress ? "default" : "secondary"}>
          {statusLabel(game.gameStatus)}
        </Badge>
        <span className="text-sm text-muted-foreground">
          {timeControlLabel({
            totalTimeLimitWhite: isSome(game.totalTimeLimitWhite) ? game.totalTimeLimitWhite : null,
            timeIncrement: isSome(game.timeIncrement) ? game.timeIncrement : null,
          })}
        </span>
        <span className="text-sm text-muted-foreground">
          Stake {formatUsdc(game.entryFee)} · Pool {formatUsdc(game.totalPrizePool)}
        </span>
        {resultText && (
          <span className="text-sm font-semibold text-primary">{resultText}</span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,640px)_1fr] gap-6">
        {/* Board + controls */}
        <div className="space-y-4">
          <Card className="bg-chess-navy-light border-border">
            <CardContent className="p-3">
              <ChessBoard
                gameData={game}
                onMoveComplete={handleMoveComplete}
                disabled={game.gameStatus !== GameStatus.InProgress}
              />
            </CardContent>
          </Card>
          <GameControlsCard game={game} onAction={refetch} />
        </div>

        {/* Right panel: players + moves */}
        <div className="space-y-3">
          <PlayerCard
            game={game}
            color={topColor}
            address={topAddress}
            isYou={myColor === topColor}
          />
          <MoveList moves={moves} result={resultText} />
          <PlayerCard
            game={game}
            color={bottomColor}
            address={bottomAddress}
            isYou={myColor === bottomColor}
          />
          {!isPlayer && game.gameStatus === GameStatus.InProgress && (
            <p className="text-xs text-muted-foreground text-center">
              You are spectating this game — every move is verified on-chain.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
