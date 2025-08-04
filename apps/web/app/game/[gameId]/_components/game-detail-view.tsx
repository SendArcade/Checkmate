"use client";

import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import ChessBoard from "./chess-board";
import { GameStatus } from "@/lib/sdk";
import { GameHeader } from "./game-header";
import { PlayersInfo } from "./plays-info";
import { FinancialDetails } from "./financial-details";
import { GameSettings } from "./game-settings";
import { GameTimeline } from "./game-timeline";
import { GameProgress } from "./game-progress";
import { GameStateDetails } from "./game-state-detail";
import { RewardClaim } from "./reward-claims";
import { DrawControls } from "./draw-control";
import { useGame } from "@/hooks/use-game";
import { Button } from "@/components/ui/button";
import { GameActions } from "./game-actions";
import { isSome } from "@solana/kit";

interface GameDetailViewProps {
  gameId: string;
}

export default function GameDetailView({ gameId }: GameDetailViewProps) {
  const router = useRouter();
  const { data: currentGame, refetch, isLoading, error } = useGame(gameId);

  const handleMoveComplete = (success: boolean, error?: string) => {
    if (success) {
      refetch();
    } else if (error) {
      console.error("Move failed:", error);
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
            enPassantSquare={
              isSome(currentGame.enPassantSquare)
                ? currentGame.enPassantSquare.value
                : undefined
            }
          />

          <DrawControls
            gameId={currentGame.gameId}
            gameStatus={currentGame.gameStatus}
            allowDrawOffers={currentGame.allowDrawOffers}
            drawOfferPending={currentGame.drawOfferPending}
            drawOfferedBy={
              isSome(currentGame.drawOfferedBy)
                ? currentGame.drawOfferedBy.value
                : undefined
            }
            drawOfferedAt={
              isSome(currentGame.drawOfferedAt)
                ? Number(currentGame.drawOfferedAt.value)
                : undefined
            }
            currentTurn={currentGame.currentTurn}
            playerWhite={currentGame.playerWhite}
            playerBlack={
              isSome(currentGame.playerBlack)
                ? currentGame.playerBlack.value
                : undefined
            }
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
              gameId={Number(currentGame.gameId)}
              gameResult={currentGame.gameResult}
              gameStatus={currentGame.gameStatus}
              winner={
                isSome(currentGame.winner)
                  ? currentGame.winner.value
                  : undefined
              }
              playerWhite={currentGame.playerWhite}
              playerBlack={
                isSome(currentGame.playerBlack)
                  ? currentGame.playerBlack.value
                  : undefined
              }
              totalPrizePool={Number(currentGame.totalPrizePool)}
              whiteClaimed={currentGame.whiteClaimed}
              blackClaimed={currentGame.blackClaimed}
              onClaimReward={refetch}
            />
          )}
        </div>

        {/* Right Column - Players and Game Info */}
        <div className="space-y-6">
          <GameActions
            gameId={Number(currentGame.gameId)}
            gameStatus={currentGame.gameStatus}
            playerWhite={currentGame.playerWhite}
            playerBlack={
              isSome(currentGame.playerBlack)
                ? currentGame.playerBlack.value
                : undefined
            }
            entryFee={Number(currentGame.entryFee)}
            onJoinGame={refetch}
            onForfeit={refetch}
            onCancel={() => {
              refetch();
              router.push("/");
            }}
          />

          <PlayersInfo
            playerWhite={currentGame.playerWhite.toString()}
            playerBlack={
              isSome(currentGame.playerBlack)
                ? currentGame.playerBlack.value.toString()
                : null
            }
            playerWhiteDeposited={currentGame.playerWhiteDeposited}
            playerBlackDeposited={currentGame.playerBlackDeposited}
            timeUsedWhite={currentGame.timeUsedWhite}
            timeUsedBlack={currentGame.timeUsedBlack}
            totalTimeLimitWhite={
              isSome(currentGame.totalTimeLimitWhite)
                ? currentGame.totalTimeLimitWhite.value
                : 0
            }
            totalTimeLimitBlack={
              isSome(currentGame.totalTimeLimitBlack)
                ? currentGame.totalTimeLimitBlack.value
                : 0
            }
          />

          <FinancialDetails
            entryFee={Number(currentGame.entryFee)}
            totalPrizePool={Number(currentGame.totalPrizePool)}
          />

          <GameSettings
            moveTimeLimit={
              isSome(currentGame.moveTimeLimit)
                ? currentGame.moveTimeLimit.value
                : 0
            }
            allowDrawOffers={currentGame.allowDrawOffers}
          />

          <GameTimeline
            createdAt={Number(currentGame.createdAt)}
            startedAt={
              isSome(currentGame.startedAt)
                ? Number(currentGame.startedAt.value)
                : 0
            }
            lastMoveAt={
              isSome(currentGame.lastMoveAt)
                ? Number(currentGame.lastMoveAt.value)
                : 0
            }
            finishedAt={
              isSome(currentGame.finishedAt)
                ? Number(currentGame.finishedAt.value)
                : 0
            }
          />
        </div>
      </div>
    </div>
  );
}
