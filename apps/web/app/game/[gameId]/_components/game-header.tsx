"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { USDC } from "@/lib/common";
import { GameAccount } from "@/lib/sdk";
import { lamportsToUsdc } from "@/lib/utils";
import { getGameStatusInfo } from "@/lib/game";
import { Crown, ArrowLeft } from "lucide-react";
import Link from "next/link";

interface GameHeaderProps {
  gameId: number | bigint;
  gameStatus: GameAccount["gameStatus"];
  ratedGame: boolean;
  totalPrizePool: number | bigint;
}

export function GameHeader({
  gameId,
  gameStatus,
  ratedGame,
  totalPrizePool,
}: GameHeaderProps) {
  const statusInfo = getGameStatusInfo(gameStatus);
  const StatusIcon = statusInfo.icon;

  return (
    <div className="mb-8">
      <Link href="/">
        <Button variant="ghost" className="mb-4 -ml-2">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Games
        </Button>
      </Link>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <h1 className="text-3xl font-bold">Game #{gameId}</h1>
          <Badge className={statusInfo.color}>
            <StatusIcon className="w-4 h-4 mr-1" />
            {statusInfo.label}
          </Badge>
          {ratedGame && (
            <Badge variant="secondary">
              <Crown className="w-4 h-4 mr-1" />
              Rated
            </Badge>
          )}
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-green-600">
            {lamportsToUsdc(totalPrizePool)} {USDC.symbol}
          </p>
          <p className="text-sm text-muted-foreground">Total Prize Pool</p>
        </div>
      </div>
    </div>
  );
}
