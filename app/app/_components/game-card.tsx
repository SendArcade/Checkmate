"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Clock,
  Loader2Icon,
  Trophy,
  UsersIcon,
  WalletIcon,
} from "lucide-react";
import { GameAccountData, GameStatus, PlayerColor } from "@/lib/sdk";
import { useGameWallet } from "@/hooks/use-game-wallet";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSdk } from "@/hooks/use-sdk";
import { toast } from "sonner";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { truncateWallet } from "@/lib/utils";

export function GameCardD({
  game,
  onGameClosed,
}: {
  game: GameAccountData;
  onGameClosed: () => void;
}) {
  const router = useRouter();
  const { publicKey, gameWallet } = useGameWallet();
  const { sdk } = useSdk();

  const [joining, setJoining] = useState(false);
  const [closing, setClosing] = useState(false);

  const handleJoinGame = async (game: GameAccountData) => {
    try {
      if (!publicKey || !gameWallet) {
        alert("Please connect your wallet to join a game.");
        return;
      }

      // validate game state

      if (gameWallet.publicKey === game.playerWhite.toBase58()) {
        router.push(`/game/${game.gameId}`);
        return;
      }

      if (gameWallet.publicKey === game.playerBlack?.toBase58()) {
        router.push(`/game/${game.gameId}`);
        return;
      }

      if (!game.playerBlack) {
        try {
          setJoining(true);
          await sdk.joinGame(game.gameId);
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

  const handleCloseGame = async (game: GameAccountData) => {
    try {
      if (!publicKey || !gameWallet) {
        toast.error("Please connect your wallet to close a game.");
        return;
      }
      setClosing(true);
      await sdk.closeGame(game.gameId);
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
        <Link href={`/game/${game.gameId}`}>
          <Button variant="outline" className="w-full">
            View Game
          </Button>
        </Link>
      );
    }

    if (gameWallet.publicKey === game.playerWhite.toBase58()) {
      return (
        <Link href={`/game/${game.gameId}`}>
          <Button variant="outline" className="w-full">
            Join Game
          </Button>
        </Link>
      );
    }

    if (game.gameStatus === GameStatus.WaitingForPlayer) {
      return (
        <Button
          onClick={() => handleJoinGame(game)}
          className="w-full bg-blue-600 hover:bg-blue-700"
        >
          {joining ? <Loader2Icon className="animate-spin" /> : null}
          {joining ? "Joining..." : "Join Game"}
        </Button>
      );
    }

    return (
      <Link href={`/game/${game.gameId}`}>
        <Button variant="outline" className="w-full">
          View Game
        </Button>
      </Link>
    );
  }

  return (
    <Card
      key={game.gameId}
      className="bg-slate-800/50 border-slate-700 hover:bg-slate-800/70 transition-colors"
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-white text-lg">
            Game #{game.gameId}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge
              variant={
                game.gameStatus === GameStatus.WaitingForPlayer
                  ? "default"
                  : "secondary"
              }
              className={
                game.gameStatus === GameStatus.WaitingForPlayer
                  ? "bg-green-600"
                  : "bg-yellow-600"
              }
            >
              {game.gameStatus === GameStatus.WaitingForPlayer
                ? "Open"
                : "In Progress"}
            </Badge>
            {game.ratedGame && (
              <Badge
                variant="outline"
                className="border-purple-500 text-purple-300"
              >
                <Trophy className="w-3 h-3 mr-1" />
                Rated
              </Badge>
            )}
            <Button onClick={() => handleCloseGame(game)} size="sm">
              {closing ? <Loader2Icon className="animate-spin" /> : null}
              {closing ? "Closing..." : "Close Game"}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-400">
              {game.entryFee} SOL
            </div>
            <div className="text-xs text-slate-400">Entry Fee</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-white flex items-center justify-center">
              <Clock className="w-4 h-4 mr-1" />
              {/* {formatTimeControl(
                              game.timeControl.initialTime,
                              game.settings.timeControl.increment
                            )} */}
            </div>
            <div className="text-xs text-slate-400">Time Control</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-white">
              {/* {game.creator.rating} */}
            </div>
            <div className="text-xs text-slate-400">Creator Rating</div>
          </div>
          <div className="text-center">
            <div className="text-sm text-slate-300">
              {/* {formatTimeAgo(game.createdAt)} */}
            </div>
            <div className="text-xs text-slate-400">Created</div>
          </div>
        </div>

        <div className="flex items-center justify-between mb-4 p-2 bg-slate-700/50 rounded">
          <span className="text-slate-300">
            Creator: {game.playerWhite.toBase58()}
          </span>
        </div>

        {game.playerBlack && (
          <div className="flex items-center justify-between mb-4 p-2 bg-slate-700/50 rounded">
            <span className="text-slate-300">
              vs {game.playerBlack.toBase58()}
            </span>
          </div>
        )}

        {/* <div className="flex gap-2 text-xs text-slate-400 mb-4">
                        {game.settings.allowDrawOffers && (
                          <Badge
                            variant="outline"
                            className="border-slate-600 text-slate-400"
                          >
                            Draw offers allowed
                          </Badge>
                        )}
                        {game.settings.autoAcceptDraws && (
                          <Badge
                            variant="outline"
                            className="border-slate-600 text-slate-400"
                          >
                            Auto-accept draws
                          </Badge>
                        )}
                      </div> */}

        {/* {game.gameStatus === GameStatus.WaitingForPlayer && (
          <Button
            className="w-full bg-blue-600 hover:bg-blue-700"
            onClick={() => onJoin(game)}
          >
            {loading ? "Joining..." : "Join Game"}
            Join Game
          </Button>
        )} */}

        {/* {game.gameStatus === GameStatus.InProgress && (
          <Button
            variant="outline"
            className="w-full border-slate-600 text-slate-300"
            disabled
          >
            Game in Progress
          </Button>
        )} */}

        {renderActionButton()}
      </CardContent>
    </Card>
  );
}

const getWinnerInfo = (game: GameAccountData) => {
  if (!game.winner) return null;

  const isWhiteWinner = game.winner.toBase58() === game.playerWhite.toBase58();
  return {
    winner: game.winner,
    isWhite: isWhiteWinner,
    result: game.gameResult,
  };
};

const getGameStatusDisplay = (game: GameAccountData) => {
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

const getStatusBadge = (game: GameAccountData) => {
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

const GameCard = ({ game, onGameClosed }: { game: GameAccountData; onGameClosed: () => void }) => {
  const router = useRouter();
  const { publicKey, gameWallet } = useGameWallet();
  const { sdk } = useSdk();

  const winnerInfo = getWinnerInfo(game);

  const [joining, setJoining] = useState(false);
  const [closing, setClosing] = useState(false);

  const handleJoinGame = async (game: GameAccountData) => {
    try {
      if (!publicKey || !gameWallet) {
        alert("Please connect your wallet to join a game.");
        return;
      }

      // validate game state

      if (gameWallet.publicKey === game.playerWhite.toBase58()) {
        router.push(`/game/${game.gameId}`);
        return;
      }

      if (gameWallet.publicKey === game.playerBlack?.toBase58()) {
        router.push(`/game/${game.gameId}`);
        return;
      }

      if (!game.playerBlack) {
        try {
          setJoining(true);
          await sdk.joinGame(game.gameId);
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

  const handleCloseGame = async (game: GameAccountData) => {
    try {
      if (!publicKey || !gameWallet) {
        toast.error("Please connect your wallet to close a game.");
        return;
      }
      setClosing(true);
      await sdk.closeGame(game.gameId);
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

    if (gameWallet.publicKey === game.playerWhite.toBase58()) {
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
            {game.entryFee / LAMPORTS_PER_SOL} SOL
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
                  {truncateWallet(game.playerWhite.toBase58(), 8, true)}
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
                      {truncateWallet(game.playerBlack.toBase58(), 8, true)}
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
            Created {formatTimeFromTimestamp(game.createdAt)}
          </div>
          {game.lastMoveAt && (
            <div>Last move {formatTimeFromTimestamp(game.lastMoveAt)}</div>
          )}
          {game.finishedAt && (
            <div>Ended {formatTimeFromTimestamp(game.finishedAt)}</div>
          )}
        </div>

        {/* Additional Game Info */}
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <div>Moves: {game.moveCount}</div>
          <div>Time: {formatMoveTime(game.moveTimeLimit!)}/move</div>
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
                {game.currentTurn}
              </span>
            </div>
          )}
        </div>

        {/* Prize Pool */}
        <div className="text-center p-2 bg-gray-50 rounded-md">
          <p className="text-sm font-medium">
            Prize Pool: {game.totalPrizePool / LAMPORTS_PER_SOL} SOL
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          {/* {game.gameStatus === GameStatus.WaitingForPlayer && (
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
          )} */}
          {renderActionButton()}
        </div>
      </CardContent>
    </Card>
  );
};

export default GameCard;