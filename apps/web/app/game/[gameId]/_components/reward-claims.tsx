"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Trophy,
  CheckCircle,
  Wallet,
  AlertCircle,
  Clock,
  Flag,
  Users,
} from "lucide-react";
import { GameResult, GameStatus } from "@/lib/sdk";
import { useGameWallet } from "@/hooks/use-game-wallet";
import { PublicKey } from "@solana/web3.js";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { lamportsToSol, truncateWallet } from "@/lib/utils";
import { toast } from "sonner";
import { useSdk } from "@/hooks/use-sdk";
// import { useGameEscrow } from "@/hooks/use-games";

// TODO fetch from platform
const platformFeePercentage = 5

interface RewardClaimProps {
  gameId: number;
  gameResult: GameResult;
  gameStatus: GameStatus;
  winner?: PublicKey;
  playerWhite: PublicKey;
  playerBlack?: PublicKey;
  totalPrizePool: number;
  // platformFeePercentage: number;
  whiteClaimed?: boolean;
  blackClaimed?: boolean;
  onClaimReward: () => void;
}

export function RewardClaim({
  gameId,
  gameResult,
  gameStatus,
  winner,
  playerWhite,
  playerBlack,
  totalPrizePool,
  // platformFeePercentage,
  whiteClaimed,
  blackClaimed,
  onClaimReward,
}: RewardClaimProps) {
  const { connected, gameWallet } = useGameWallet();
  const { sdk } = useSdk();
  const { setVisible } = useWalletModal();
  const isWalletConnected = connected && !!gameWallet?.publicKey;

  // const { data: gameEscrow } = useGameEscrow(gameId, {
  //   enabled: isWalletConnected,
  // });

  const [isClaiming, setIsClaiming] = useState(false);

  // Calculate rewards
  const platformFee = (totalPrizePool * platformFeePercentage) / 100;
  const winnerPrize = totalPrizePool - platformFee;
  const drawPrize = winnerPrize / 2; // Each player gets half in case of draw

  // Check if game result is a draw
  const isDrawResult = [
    GameResult.Stalemate,
    GameResult.FiftyMoveRule,
    GameResult.InsufficientMaterial,
    GameResult.ThreefoldRepetition,
    GameResult.DrawByAgreement,
  ].includes(gameResult);

  // Check if game has no rewards (cancelled, abandoned, disputed)
  const hasNoRewards =
    [GameResult.Abandoned, GameStatus.Cancelled, GameStatus.Disputed].includes(
      gameResult as any
    ) || [GameStatus.Cancelled, GameStatus.Disputed].includes(gameStatus);

  const winnerString = winner?.toBase58();
  const playerWhiteString = playerWhite.toBase58();
  const playerBlackString = playerBlack?.toBase58();

  const isUserWinner =
    winnerString &&
    gameWallet?.publicKey &&
    winnerString === gameWallet?.publicKey;

  const isUserInDraw =
    isDrawResult &&
    gameWallet?.publicKey &&
    (gameWallet?.publicKey === playerWhiteString ||
      gameWallet?.publicKey === playerBlackString);

  const isEligibleForReward = !hasNoRewards && (isUserWinner || isUserInDraw);

  const hasClaimedReward =
    (gameWallet?.publicKey === playerWhiteString && !!whiteClaimed) ||
    (gameWallet?.publicKey === playerBlackString && !!blackClaimed);

  const rewardAmount = isUserWinner
    ? winnerPrize
    : isUserInDraw
    ? drawPrize
    : 0;

  const handleClaimReward = async () => {
    if (!isEligibleForReward || hasClaimedReward || !isWalletConnected) return;

    setIsClaiming(true);
    const id = toast.loading("Claiming your reward...");
    try {
      const result = await sdk.claimWinnings(gameId);

      console.log("Claim result:", result.signature);

      toast.success("Reward claimed successfully!", {
        id,
      });
      onClaimReward();
    } catch (error) {
      console.error("Failed to claim reward:", error);
      toast.error("Failed to claim reward. Please try again.", {
        id,
      });
    } finally {
      setIsClaiming(false);
    }
  };

  if (
    ![
      GameStatus.Finished,
      GameStatus.Cancelled,
      GameStatus.Disputed,
      GameStatus.TimedOut,
    ].includes(gameStatus)
  ) {
    return null;
  }

  const getGameResultDisplay = () => {
    if (gameStatus === GameStatus.Cancelled) {
      return {
        title: "Game Cancelled",
        description: "Game was cancelled - deposits will be refunded",
        color: "text-orange-600",
        icon: AlertCircle,
      };
    }

    if (gameStatus === GameStatus.Disputed) {
      return {
        title: "Game Disputed",
        description: "Game is under review - rewards on hold",
        color: "text-red-600",
        icon: AlertCircle,
      };
    }

    if (gameStatus === GameStatus.TimedOut) {
      const winnerString = winner?.toString();
      return {
        title: "Game Timed Out",
        description: winnerString
          ? `Winner by timeout: ${winnerString.slice(
              0,
              8
            )}...${winnerString.slice(-8)}`
          : "Game timed out",
        color: "text-orange-600",
        icon: Clock,
      };
    }

    // Handle game results
    switch (gameResult) {
      case GameResult.Checkmate:
        const checkmateWinnerString = winner?.toString();
        return {
          title: "Checkmate!",
          description: checkmateWinnerString
            ? `Winner: ${checkmateWinnerString.slice(
                0,
                8
              )}...${checkmateWinnerString.slice(-8)}`
            : "Game won by checkmate",
          color: "text-green-600",
          icon: Trophy,
        };
      case GameResult.Resignation:
        const resignationWinnerString = winner?.toString();
        return {
          title: "Won by Resignation",
          description: resignationWinnerString
            ? `Winner: ${resignationWinnerString.slice(
                0,
                8
              )}...${resignationWinnerString.slice(-8)}`
            : "Opponent resigned",
          color: "text-blue-600",
          icon: Flag,
        };
      case GameResult.TimeOut:
        const timeoutWinnerString = winner?.toString();
        return {
          title: "Won by Timeout",
          description: timeoutWinnerString
            ? `Winner: ${timeoutWinnerString.slice(
                0,
                8
              )}...${timeoutWinnerString.slice(-8)}`
            : "Opponent ran out of time",
          color: "text-orange-600",
          icon: Clock,
        };
      case GameResult.Stalemate:
        return {
          title: "Stalemate",
          description: "Game drawn - both players share the prize",
          color: "text-gray-600",
          icon: Users,
        };
      case GameResult.FiftyMoveRule:
        return {
          title: "Draw by 50-Move Rule",
          description: "Game drawn - both players share the prize",
          color: "text-gray-600",
          icon: Users,
        };
      case GameResult.InsufficientMaterial:
        return {
          title: "Draw by Insufficient Material",
          description: "Game drawn - both players share the prize",
          color: "text-gray-600",
          icon: Users,
        };
      case GameResult.ThreefoldRepetition:
        return {
          title: "Draw by Repetition",
          description: "Game drawn - both players share the prize",
          color: "text-gray-600",
          icon: Users,
        };
      case GameResult.DrawByAgreement:
        return {
          title: "Draw by Agreement",
          description: "Players agreed to draw - both share the prize",
          color: "text-gray-600",
          icon: Users,
        };
      case GameResult.Abandoned:
        return {
          title: "Game Abandoned",
          description: "Game was abandoned - no rewards",
          color: "text-red-600",
          icon: AlertCircle,
        };
      default:
        return {
          title: "Game Finished",
          description: "Game completed",
          color: "text-gray-600",
          icon: Trophy,
        };
    }
  };

  const resultDisplay = getGameResultDisplay();
  const ResultIcon = resultDisplay.icon;

  return (
    <Card className="border-2 border-dashed border-gray-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ResultIcon className={`w-5 h-5 ${resultDisplay.color}`} />
          Game Result
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Game Result */}
        <div className="text-center space-y-2">
          <h3 className={`text-xl font-bold ${resultDisplay.color}`}>
            {resultDisplay.title}
          </h3>
          <p className="text-sm text-muted-foreground">
            {resultDisplay.description}
          </p>
        </div>

        {/* Prize Distribution */}
        {!hasNoRewards && (
          <div className="space-y-2">
            <h4 className="font-semibold">Prize Distribution:</h4>
            {isDrawResult ? (
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Each Player:</span>
                  <span className="font-semibold">
                    {lamportsToSol(drawPrize)} SOL
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Platform Fee:</span>
                  <span>{lamportsToSol(platformFee)} SOL</span>
                </div>
              </div>
            ) : (
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Winner Prize:</span>
                  <span className="font-semibold text-green-600">
                    {lamportsToSol(winnerPrize)} SOL
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Platform Fee:</span>
                  <span>{lamportsToSol(platformFee)} SOL</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Reward Claim Section */}
        {!hasNoRewards && (
          <div className="space-y-3 pt-4 border-t">
            {!isWalletConnected ? (
              <div className="text-center space-y-3">
                <p className="text-sm text-muted-foreground">
                  Connect your wallet to claim rewards
                </p>
                <Button onClick={() => setVisible(true)} className="w-full">
                  <Wallet className="w-4 h-4 mr-2" />
                  Connect Wallet
                </Button>
              </div>
            ) : !isEligibleForReward ? (
              <div className="text-center space-y-2">
                <Badge variant="outline" className="bg-gray-50">
                  Not Eligible for Rewards
                </Badge>
                <p className="text-xs text-muted-foreground">
                  You were not a participant in this game
                </p>
              </div>
            ) : hasClaimedReward ? (
              <div className="text-center space-y-2">
                <Badge
                  variant="outline"
                  className="bg-green-50 text-green-700 border-green-200"
                >
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Reward Claimed
                </Badge>
                <p className="text-sm font-semibold text-green-600">
                  {lamportsToSol(rewardAmount)} SOL claimed successfully
                </p>
                <p className="text-xs text-muted-foreground">
                  Reward has been transferred to your wallet
                </p>
              </div>
            ) : (
              <div className="text-center space-y-3">
                <div className="space-y-1">
                  <p className="text-sm font-semibold">You can claim:</p>
                  <p className="text-2xl font-bold text-green-600">
                    {lamportsToSol(rewardAmount)} SOL
                  </p>
                </div>
                <Button
                  onClick={handleClaimReward}
                  disabled={isClaiming}
                  className="w-full"
                  size="lg"
                >
                  {isClaiming ? (
                    <>
                      <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Claiming...
                    </>
                  ) : (
                    <>
                      <Trophy className="w-4 h-4 mr-2" />
                      Claim Reward
                    </>
                  )}
                </Button>
                <p className="text-xs text-muted-foreground">
                  Reward will be transferred to:{" "}
                  {truncateWallet(gameWallet.publicKey, 8, true)}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Special messages for no-reward scenarios */}
        {hasNoRewards && (
          <div className="text-center space-y-2 pt-4 border-t">
            <Badge variant="outline" className="bg-gray-50">
              No Rewards Available
            </Badge>
            <p className="text-xs text-muted-foreground">
              {gameStatus === GameStatus.Cancelled &&
                "Deposits will be refunded to players"}
              {gameStatus === GameStatus.Disputed &&
                "Rewards are on hold pending resolution"}
              {gameResult === GameResult.Abandoned &&
                "Game was abandoned before completion"}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
