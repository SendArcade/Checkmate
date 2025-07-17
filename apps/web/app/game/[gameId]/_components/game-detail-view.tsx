"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import ChessBoard from "./chess-board";
import {
  GameAccountData,
  GameResult,
  GameStatus,
  PlayerColor,
} from "@/lib/sdk";
import { toast } from "sonner";
import { GameHeader } from "./game-header";
import { PlayersInfo } from "./plays-info";
import { FinancialDetails } from "./financial-details";
import { GameSettings } from "./game-settings";
import { GameTimeline } from "./game-timeline";
import { GameProgress } from "./game-progress";
import { GameStateDetails } from "./game-state-detail";
import { PublicKey } from "@solana/web3.js";
import { RewardClaim } from "./reward-claims";
import { useGameWallet } from "@/hooks/use-game-wallet";
import { DrawControls } from "./draw-control";
import { useGame } from "@/hooks/use-games";
import { Button } from "@/components/ui/button";
import { GameActions } from "./game-actions";

interface GameDetailViewProps {
  gameId: string;
}

export default function GameDetailView({ gameId }: GameDetailViewProps) {
  const router = useRouter();
  const { data: currentGame, refetch, isLoading, error } = useGame(gameId);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleMoveComplete = (success: boolean, error?: string) => {
    if (success) {
      refetch();
    } else if (error) {
      console.error("Move failed:", error);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refetch();
      toast.success("Game data refreshed");
    } catch (error) {
      toast.error("Failed to refresh game data");
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleBackToGames = () => {
    router.push("/");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-xl">Loading game...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-center">
          <p className="text-xl mb-4 text-red-400">Error: {error.message}</p>
          <Button
            onClick={handleBackToGames}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Back to Games
          </Button>
        </div>
      </div>
    );
  }

  if (!currentGame) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-center">
          <p className="text-xl mb-4">Game not found</p>
          <p className="text-slate-400 mb-6">
            The game with address "{gameId}" could not be found.
          </p>
          <Button
            onClick={handleBackToGames}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Back to Games
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <GameHeader
        gameId={currentGame.gameId}
        gameStatus={currentGame.gameStatus}
        ratedGame={currentGame.ratedGame}
        totalPrizePool={currentGame.totalPrizePool}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardContent>
              <ChessBoard
                gameData={currentGame}
                onMoveComplete={handleMoveComplete}
                disabled={currentGame.gameStatus !== GameStatus.InProgress}
              />
            </CardContent>
          </Card>

          <GameProgress
            moveCount={currentGame.moveCount}
            fullmoveNumber={currentGame.fullmoveNumber}
            halfmoveClock={currentGame.halfmoveClock}
          />

          <GameStateDetails
            castlingRights={currentGame.castlingRights}
            kingWhiteSquare={currentGame.kingWhiteSquare}
            kingBlackSquare={currentGame.kingBlackSquare}
            enPassantSquare={currentGame.enPassantSquare}
          />

          <DrawControls
            gameId={currentGame.gameId}
            gameStatus={currentGame.gameStatus}
            allowDrawOffers={currentGame.allowDrawOffers}
            drawOfferPending={currentGame.drawOfferPending}
            drawOfferedBy={currentGame.drawOfferedBy}
            drawOfferedAt={currentGame.drawOfferedAt}
            currentTurn={currentGame.currentTurn}
            playerWhite={currentGame.playerWhite}
            playerBlack={currentGame.playerBlack}
            onOfferDraw={refetch}
            onAcceptDraw={refetch}
            onRejectDraw={refetch}
          />

          {[
            GameStatus.Finished,
            GameStatus.Cancelled,
            GameStatus.Disputed,
            GameStatus.TimedOut,
          ].includes(currentGame.gameStatus) && (
            <RewardClaim
              gameId={currentGame.gameId}
              gameResult={currentGame.gameResult}
              gameStatus={currentGame.gameStatus}
              winner={currentGame.winner}
              playerWhite={currentGame.playerWhite}
              playerBlack={currentGame.playerBlack}
              totalPrizePool={currentGame.totalPrizePool}
              // platformFeePercentage={currentGame.platformFeePercentage}
              whiteClaimed={currentGame.whiteClaimed}
              blackClaimed={currentGame.blackClaimed}
              onClaimReward={refetch}
            />
          )}
        </div>

        {/* Right Column - Players and Game Info */}
        <div className="space-y-6">
          <GameActions
            gameId={currentGame.gameId}
            gameStatus={currentGame.gameStatus}
            playerWhite={currentGame.playerWhite}
            playerBlack={currentGame.playerBlack}
            entryFee={currentGame.entryFee}
            onJoinGame={refetch}
            onForfeit={refetch}
            onCancel={() => {
              refetch();
              router.push("/");
            }}
          />

          <PlayersInfo
            playerWhite={currentGame.playerWhite.toBase58()}
            playerBlack={currentGame.playerBlack?.toBase58() || null}
            playerWhiteDeposited={currentGame.playerWhiteDeposited}
            playerBlackDeposited={currentGame.playerBlackDeposited}
            timeUsedWhite={currentGame.timeUsedWhite}
            timeUsedBlack={currentGame.timeUsedBlack}
            totalTimeLimitWhite={currentGame.totalTimeLimitWhite ?? 0}
            totalTimeLimitBlack={currentGame.totalTimeLimitBlack ?? 0}
          />

          <FinancialDetails
            entryFee={currentGame.entryFee}
            totalPrizePool={currentGame.totalPrizePool}
            // platformFeePercentage={currentGame.platformFeePercentage}
          />

          <GameSettings
            moveTimeLimit={currentGame.moveTimeLimit ?? 0}
            allowDrawOffers={currentGame.allowDrawOffers}
            // autoAcceptDraws={currentGame.autoAcceptDraws}
          />

          <GameTimeline
            createdAt={currentGame.createdAt}
            startedAt={currentGame.startedAt}
            lastMoveAt={currentGame.lastMoveAt}
            finishedAt={currentGame.finishedAt}
          />
        </div>
      </div>
    </div>
  );
}
