"use client";

import ChessBoard from "./chess-board";
import { DrawControls } from "./draw-control";
import { FinancialDetails } from "./financial-details";
import { GameActions } from "./game-actions";
import { GameHeader } from "./game-header";
import { GameProgress } from "./game-progress";
import { GameSettings } from "./game-settings";
import { GameStateDetails } from "./game-state-detail";
import { GameTimeline } from "./game-timeline";
import { PlayersInfo } from "./plays-info";
import { RewardClaim } from "./reward-claims";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useGame } from "@/hooks/use-game";
import { GameStatus } from "@/lib/sdk";
import { isSome } from "@solana/kit";
import { useRouter } from "next/navigation";

interface GameDetailViewProps {
  gameId: string;
}

function GameLoadingState() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="text-white text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
        <p className="text-xl">Loading game...</p>
      </div>
    </div>
  );
}

interface GameErrorStateProps {
  error: Error;
  onBackToGames: () => void;
}

function GameErrorState({ error, onBackToGames }: GameErrorStateProps) {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="text-white text-center">
        <p className="text-xl mb-4 text-destructive-foreground">
          Error: {error.message}
        </p>
        <Button onClick={onBackToGames}>Back to Games</Button>
      </div>
    </div>
  );
}

interface GameNotFoundStateProps {
  onBackToGames: () => void;
}

function GameNotFoundState({ onBackToGames }: GameNotFoundStateProps) {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="text-center">
        <p className="text-xl mb-4">Game not found</p>
        <p className="text-muted-foreground mb-6">
          The game could not be found.
        </p>
        <Button onClick={onBackToGames}>Back to home</Button>
      </div>
    </div>
  );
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
    return <GameLoadingState />;
  }

  if (error) {
    return <GameErrorState error={error} onBackToGames={handleBackToGames} />;
  }

  if (!currentGame) {
    return <GameNotFoundState onBackToGames={handleBackToGames} />;
  }

  return (
    <div className="container mx-auto py-8">
      <GameHeader
        gameId={currentGame.gameId}
        gameStatus={currentGame.gameStatus}
        ratedGame={currentGame.ratedGame}
        totalPrizePool={currentGame.totalPrizePool}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* {[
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
          )} */}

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
        </div>

        {/* Right Column*/}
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
