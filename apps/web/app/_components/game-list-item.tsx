"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useGameWallet } from "@/hooks/use-game-wallet";
import { useSdk } from "@/hooks/use-sdk";
import { USDC } from "@/lib/common";
import { lamportsToUsdc, truncateWallet } from "@/lib/utils";
import { GameAccount, GameStatus } from "@checkmate/sdk";
import { isNone, isSome } from "@solana/kit";
import { Trophy, WalletIcon, Loader2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

const getWinnerInfo = (game: GameAccount) => {
  if (!isSome(game.winner)) return null;

  const winner = game.winner.value;
  const isWhiteWinner = winner === game.playerWhite;
  return {
    winner,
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

export const GameListItem = (
  { game, onGameClosed }: { game: GameAccount; onGameClosed: () => void }
) => {
  const winnerInfo = getWinnerInfo(game);
  const statusInfo = getGameStatusDisplay(game);
  const { isConnected, gameWallet } = useGameWallet();
  const { sdk } = useSdk();
  const router = useRouter();
  const [joining, setJoining] = useState(false);
  const [closing, setClosing] = useState(false);

  const handleRowClick = () => {
    router.push(`/game/${game.gameId}`);
  };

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
          const result = await sdk.joinGame(Number(game.gameId));
          if (result.success) {
            router.push(`/game/${game.gameId}`);
          } else {
            toast.error("Failed to join game. Please try again.");
          }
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

  const renderActionButton = () => {
    if (!gameWallet) {
      return (
        <Link href={`/game/${game.gameId}`}>
          <Button variant="link" size="sm">
            Watch Game
          </Button>
        </Link>
      );
    }

    if (gameWallet.address === game.playerWhite) {
      return (
        <div className="flex items-center gap-2">
          <Link href={`/game/${game.gameId}`}>
            <Button size="sm">Join Game</Button>
          </Link>
          {/* <Button
            size="sm"
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation();
              handleCloseGame(game);
            }}
          >
            {closing ? <Loader2Icon className="w-4 h-4 animate-spin" /> : null}
            {closing ? "Closing..." : "Close Game"}
          </Button> */}
        </div>
      );
    }

    if (game.gameStatus === GameStatus.WaitingForPlayer) {
      return (
        <Button
          onClick={(e: React.MouseEvent) => {
            e.stopPropagation();
            handleJoinGame(game);
          }}
          size="sm"
        >
          {joining ? <Loader2Icon className="w-4 h-4 animate-spin" /> : null}
          {joining ? "Joining..." : "Join Game"}
        </Button>
      );
    }

    return (
      <Link href={`/game/${game.gameId}`}>
        <Button variant="link" size="sm">
          Watch Game
        </Button>
      </Link>
    );
  };

  return (
    <div
      className="flex items-center justify-between py-3 border-b border-border hover:bg-muted/30 cursor-pointer transition-colors"
      onClick={handleRowClick}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className="flex flex-col">
          <span className="font-medium text-sm">Game #{game.gameId}</span>
          <Badge
            variant="outline"
            className={`${statusInfo.color} text-xs w-fit`}
          >
            {statusInfo.label}
          </Badge>
        </div>
      </div>

      <div className="flex items-center gap-2 min-w-0 flex-1">
        <div className="flex flex-col text-sm">
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
            <span className="text-muted-foreground">
              {truncateWallet(game.playerWhite.toString(), 6, true)}
            </span>
            {winnerInfo && winnerInfo.isWhite && (
              <Trophy className="w-3 h-3 text-yellow-500" />
            )}
          </div>
          <div className="flex items-center gap-1 mt-1">
            <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
            <span className="text-muted-foreground">
              {isSome(game.playerBlack)
                ? truncateWallet(game.playerBlack.value.toString(), 6, true)
                : "Waiting..."}
            </span>
            {winnerInfo && !winnerInfo.isWhite && (
              <Trophy className="w-3 h-3 text-yellow-500" />
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 text-sm font-medium min-w-0 flex-1">
        <WalletIcon className="w-4 h-4" />
        <span>
          {Number(game.entryFee) === 0
            ? "Free"
            : `${lamportsToUsdc(game.entryFee)} ${USDC.symbol}`}
        </span>
      </div>

      <div className="flex items-center gap-2 min-w-0 flex-1">
        {winnerInfo ? (
          <div className="flex items-center gap-1 text-sm">
            <Trophy className="w-4 h-4 text-yellow-500" />
            <span className="text-muted-foreground">
              {winnerInfo.isWhite ? "White" : "Black"} wins
            </span>
          </div>
        ) : game.gameStatus === GameStatus.InProgress ? (
          <span className="text-sm text-blue-600">Playing</span>
        ) : (
          <span className="text-sm text-muted-foreground">-</span>
        )}
      </div>

      <div className="min-w-[120px] text-right">{renderActionButton()}</div>
    </div>
  );
};
