"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Clock,
  Loader2Icon,
  Trophy,
  UsersIcon,
  WalletIcon,
} from "lucide-react";
import { GameAccount, GameStatus, PlayerColor } from "@checkmate/sdk";
import { useGameWallet } from "@/hooks/use-game-wallet";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSdk } from "@/hooks/use-sdk";
import { toast } from "sonner";
import { lamportsToUsdc, truncateWallet } from "@/lib/utils";
import { USDC } from "@/lib/common";
import { isNone, isSome } from "@solana/kit";

const getWinnerInfo = (game: GameAccount) => {
  if (!game.winner) return null;

  const isWhiteWinner =
    isSome(game.winner) && game.winner.value === game.playerWhite;
  return {
    winner: game.winner,
    isWhite: isWhiteWinner,
    result: game.gameResult,
  };
};

const getGameStatusDisplay = (game: GameAccount) => {
  if (game.gameStatus === GameStatus.WaitingForPlayer) {
    return {
      status: "open",
      label: "Open",
      color: "bg-green-50 text-green-700 border-green-200",
    };
  } else if (game.gameStatus === GameStatus.InProgress) {
    return {
      status: "in_progress",
      label: "In Progress",
      color: "bg-blue-50 text-blue-700 border-blue-200",
    };
  } else if (game.gameStatus === GameStatus.Finished) {
    return {
      status: "ended",
      label: "Finished",
      color: "bg-gray-50 text-gray-700 border-gray-200",
    };
  } else {
    return {
      status: "abandoned",
      label: "Abandoned",
      color: "bg-red-50 text-red-700 border-red-200",
    };
  }
};

const getStatusBadge = (game: GameAccount) => {
  const statusInfo = getGameStatusDisplay(game);
  return (
    <Badge variant="outline" className={statusInfo.color}>
      {statusInfo.label}
    </Badge>
  );
};

const formatTimeFromTimestamp = (timestamp: number) => {
  const now = Math.floor(Date.now() / 1000);
  const diffInMinutes = Math.floor((now - timestamp) / 60);

  if (diffInMinutes < 60) {
    return `${diffInMinutes}m ago`;
  } else if (diffInMinutes < 1440) {
    return `${Math.floor(diffInMinutes / 60)}h ago`;
  } else {
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  }
};

const formatMoveTime = (seconds: number | null) => {
  if (!seconds) return "No limit";
  if (seconds < 60) return `${seconds}s`;
  return `${Math.floor(seconds / 60)}m`;
};

const GameCard = ({
  game,
  onGameClosed,
}: {
  game: GameAccount;
  onGameClosed: () => void;
}) => {
  const winnerInfo = getWinnerInfo(game);

  const router = useRouter();
  const { isConnected, gameWallet } = useGameWallet();
  const { sdk } = useSdk();

  const [joining, setJoining] = useState(false);
  const [closing, setClosing] = useState(false);

  const handleJoinGame = async (game: GameAccount) => {
    try {
      if (!isConnected || !gameWallet) {
        alert("Please connect your wallet to join a game.");
        return;
      }

      if (gameWallet.address === game.playerWhite) {
        router.push(`/game/${game.gameId}`);
        return;
      }

      if (
        isSome(game.playerBlack) &&
        gameWallet.address === game.playerBlack.value
      ) {
        router.push(`/game/${game.gameId}`);
        return;
      }

      if (isNone(game.playerBlack)) {
        try {
          setJoining(true);
          await sdk.joinGame(Number(game.gameId));
          router.push(`/game/${game.gameId}`);
        } catch (error) {
          console.error("Error joining game:", error);
          toast.error("Failed to join game. Please try again.");
        } finally {
          setJoining(false);
        }
      }
    } catch (error) {
      console.error("Failed to join game:", error);
      toast.error("Failed to join game. Please try again.");
    }
  };

  const handleCloseGame = async (game: GameAccount) => {
    try {
      if (!isConnected || !gameWallet) {
        toast.error("Please connect your wallet to close a game.");
        return;
      }
      setClosing(true);
      await sdk.closeGame(Number(game.gameId));
      toast.success("Game closed successfully.");
      onGameClosed();
    } catch (error) {
      console.error("Failed to close game:", error);
      toast.error("Failed to close game. Please try again.");
    } finally {
      setClosing(false);
    }
  };

  function renderActionButton() {
    if (!gameWallet) {
      return (
        <Link href={`/game/${game.gameId}`} className="w-full">
          <Button variant="outline" className="w-full" size="sm">
            Watch Game
          </Button>
        </Link>
      );
    }

    if (gameWallet.address === game.playerWhite) {
      return (
        <div className="flex items-center gap-2 w-full">
          <Link href={`/game/${game.gameId}`} className="w-full flex-1">
            <Button variant="outline" className="w-full" size="sm">
              Join Game
            </Button>
          </Link>
          <Button
            className="w-full flex-1"
            size="sm"
            onClick={() => handleCloseGame(game)}
          >
            {closing ? <Loader2Icon className="animate-spin" /> : null}
            {closing ? "Closing..." : "Close Game"}
          </Button>
        </div>
      );
    }

    if (game.gameStatus === GameStatus.WaitingForPlayer) {
      return (
        <Button
          onClick={() => handleJoinGame(game)}
          className="w-full"
          size="sm"
        >
          {joining ? <Loader2Icon className="animate-spin" /> : null}
          {joining ? "Joining..." : "Join Game"}
        </Button>
      );
    }

    return (
      <Link href={`/game/${game.gameId}`} className="w-full">
        <Button variant="outline" className="w-full" size="sm">
          Watch Game
        </Button>
      </Link>
    );
  }

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-lg">Game #{game.gameId}</h3>
            {getStatusBadge(game)}
            {game.ratedGame && (
              <Badge variant="secondary" className="text-xs">
                Rated
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1 text-sm font-medium">
            <WalletIcon className="w-4 h-4" />
            {lamportsToUsdc(game.entryFee)} {USDC.symbol}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Players */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar className="w-8 h-8">
                <AvatarFallback className="bg-blue-100 text-blue-700">
                  W
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium text-sm">White Player</p>
                <p className="text-xs text-muted-foreground">
                  {truncateWallet(game.playerWhite.toString(), 8, true)}
                </p>
                {!game.playerWhiteDeposited && (
                  <p className="text-xs text-orange-600">Deposit pending</p>
                )}
              </div>
            </div>
            {winnerInfo && winnerInfo.isWhite && (
              <Trophy className="w-4 h-4 text-yellow-500" />
            )}
          </div>

          <div className="flex items-center justify-center">
            <div className="text-xs text-muted-foreground">VS</div>
          </div>

          <div className="flex items-center justify-between">
            {game.playerBlack ? (
              <>
                <div className="flex items-center gap-3">
                  <Avatar className="w-8 h-8">
                    <AvatarFallback className="bg-purple-100 text-purple-700">
                      B
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-sm">Black Player</p>
                    <p className="text-xs text-muted-foreground">
                      {isSome(game.playerBlack)
                        ? truncateWallet(
                            game.playerBlack.value.toString(),
                            8,
                            true
                          )
                        : "Unknown"}
                    </p>
                    {!game.playerBlackDeposited && (
                      <p className="text-xs text-orange-600">Deposit pending</p>
                    )}
                  </div>
                </div>
                {winnerInfo && !winnerInfo.isWhite && (
                  <Trophy className="w-4 h-4 text-yellow-500" />
                )}
              </>
            ) : (
              <div className="flex items-center gap-3">
                <Avatar className="w-8 h-8">
                  <AvatarFallback className="bg-gray-100 text-gray-400">
                    <UsersIcon className="w-4 h-4" />
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium text-sm text-muted-foreground">
                    Waiting for opponent
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Join this game
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Game Info */}
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Created {formatTimeFromTimestamp(Number(game.createdAt))}
          </div>
          {game.lastMoveAt && (
            <div>
              Last move {formatTimeFromTimestamp(Number(game.lastMoveAt))}
            </div>
          )}
          {game.finishedAt && (
            <div>Ended {formatTimeFromTimestamp(Number(game.finishedAt))}</div>
          )}
        </div>

        {/* Additional Game Info */}
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <div>Moves: {game.moveCount}</div>
          <div>
            Time:{" "}
            {isSome(game.moveTimeLimit)
              ? formatMoveTime(game.moveTimeLimit.value)
              : "Unknown"}
            /move
          </div>
          {game.gameStatus === GameStatus.InProgress && (
            <div className="flex items-center gap-1">
              Turn:{" "}
              <span
                className={
                  game.currentTurn === PlayerColor.White
                    ? "text-blue-600"
                    : "text-purple-600"
                }
              >
                {game.currentTurn === PlayerColor.White ? "White" : "Black"}
              </span>
            </div>
          )}
        </div>

        {/* Draw Offer Indicator */}
        {game.drawOfferPending && (
          <div className="text-center">
            <Badge
              variant="outline"
              className="bg-yellow-50 text-yellow-700 border-yellow-200 text-xs"
            >
              Draw Offer Pending
            </Badge>
          </div>
        )}

        {/* Prize Pool */}
        <div className="text-center p-2 bg-gray-50 rounded-md">
          <p className="text-sm font-medium">
            Prize Pool: {lamportsToUsdc(game.totalPrizePool)} SOL
          </p>
        </div>

        {/* Action Buttons */}
        {/* <div className="flex gap-2">
          {game.gameStatus === GameStatus.WaitingForPlayer && (
            <Button className="flex-1" size="sm">
              Join Game
            </Button>
          )}
          {game.gameStatus === GameStatus.InProgress && (
            <Button className="flex-1" variant="outline" size="sm">
              Watch Game
            </Button>
          )}
          {game.gameStatus === GameStatus.Finished && (
            <Button className="flex-1" variant="outline" size="sm">
              View Game
            </Button>
          )}
        </div> */}
        {renderActionButton()}
      </CardContent>
    </Card>
  );
};

export default GameCard;
