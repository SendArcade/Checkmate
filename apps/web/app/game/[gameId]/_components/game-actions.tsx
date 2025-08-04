"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { WalletConnectButton } from "@/components/wallet-connect-button";
import { Wallet, Users, Play, AlertCircle, Flag } from "lucide-react";
import { GameStatus } from "@/lib/sdk";
import { useGameWallet } from "@/hooks/use-game-wallet";
import { useSdk } from "@/hooks/use-sdk";
import { toast } from "sonner";
import { lamportsToSol, lamportsToUsdc, truncateWallet } from "@/lib/utils";
import { Address } from "@solana/kit";
import { USDC } from "@/lib/common";

interface GameActionsProps {
  gameId: number;
  gameStatus: GameStatus;
  playerWhite: Address;
  playerBlack?: Address;
  entryFee: number;
  onJoinGame: () => void;
  onForfeit: () => void;
  onCancel: () => void;
}

export function GameActions({
  gameId,
  gameStatus,
  playerWhite,
  playerBlack,
  entryFee,
  onJoinGame,
  onForfeit,
  onCancel,
}: GameActionsProps) {
  const { isConnected, gameWallet } = useGameWallet();
  const { sdk } = useSdk();
  const isWalletConnected = isConnected && !!gameWallet?.address;

  const [isJoining, setIsJoining] = useState(false);
  const [isForfeiting, setIsForfeiting] = useState(false);
  const [showForfeitConfirm, setShowForfeitConfirm] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [isCanceling, setIsCanceling] = useState(false);

  const handleJoinGame = async () => {
    setIsJoining(true);
    try {
      await onJoinGame();
    } catch (error) {
      console.error("Failed to join game:", error);
    } finally {
      setIsJoining(false);
    }
  };

  const handleForfeit = async () => {
    setIsForfeiting(true);
    const id = toast.loading("Processing forfeit...");
    try {
      const result = await sdk.forfeitGame(gameId);
      console.log("result:", result.signature);

      if (result.success) {
        toast.success("Game forfeited successfully!", {
          id,
        });
      } else {
        toast.error("Failed to forfeit game. Please try again.", {
          id,
          description: result.error || "Unknown error",
        });
      }

      await onForfeit();
      setShowForfeitConfirm(false);
    } catch (error) {
      console.error("Failed to forfeit game:", error);
      toast.error("Failed to forfeit game. Please try again.", {
        id,
      });
    } finally {
      setIsForfeiting(false);
    }
  };

  const handleCancel = async () => {
    setIsCanceling(true);
    const id = toast.loading("Processing cancellation...");
    try {
      const result = await sdk.cancelGame(gameId);
      console.log("result:", result.signature);

      if (result.success) {
        toast.success("Game cancelled successfully!", {
          id,
        });
      } else {
        toast.error("Failed to cancel game. Please try again.", {
          id,
          description: result.error || "Unknown error",
        });
      }

      await onCancel();
      setShowCancelConfirm(false);
    } catch (error) {
      console.error("Failed to cancel game:", error);
      toast.error("Failed to cancel game. Please try again.", {
        id,
      });
    } finally {
      setIsCanceling(false);
    }
  };

  // Check if user is already a player in this game
  const userWalletString = gameWallet?.address.toString();
  const playerWhiteString = playerWhite.toString();
  const playerBlackString = playerBlack?.toString();
  const isUserWhite = userWalletString === playerWhiteString;
  const isUserBlack = userWalletString === playerBlackString;
  const isUserAlreadyPlayer = userWalletString && (isUserWhite || isUserBlack);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Play className="w-5 h-5" />
          Game Actions
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isWalletConnected ? (
          <div className="text-center space-y-3">
            <div className="p-4 bg-blue-50 rounded-lg">
              <Wallet className="w-8 h-8 mx-auto mb-2 text-blue-600" />
              <p className="text-sm font-medium text-blue-900">
                Connect Your Wallet
              </p>
              <p className="text-xs text-blue-700 mt-1">
                Connect your wallet to join games and interact with the platform
              </p>
            </div>
            {/* <Button
              onClick={() => setVisible(true)}
              className="w-full"
              size="lg"
            >
              <Wallet className="w-4 h-4 mr-2" />
              Connect Wallet
            </Button> */}
            <WalletConnectButton />
          </div>
        ) : gameStatus === GameStatus.WaitingForPlayer ? (
          <div className="space-y-3">
            {isUserAlreadyPlayer ? (
              <div className="text-center space-y-2">
                <Badge
                  variant="outline"
                  className="bg-blue-50 text-blue-700 border-blue-200"
                >
                  <Users className="w-3 h-3 mr-1" />
                  You're in this game
                </Badge>
                <p className="text-sm text-muted-foreground">
                  Waiting for another player to join...
                </p>

                {showCancelConfirm ? (
                  <div className="p-3 bg-red-50 rounded-lg border border-red-200">
                    <div className="text-center space-y-3">
                      <div>
                        <Flag className="w-6 h-6 mx-auto mb-2 text-red-600" />
                        <p className="text-sm font-medium text-red-900">
                          Cancel this game?
                        </p>
                        <p className="text-xs text-red-700 mt-1">
                          Are you sure you want to cancel this game?
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          onClick={handleCancel}
                          disabled={isCanceling}
                          variant="destructive"
                          size="sm"
                          className="flex-1"
                        >
                          {isCanceling ? (
                            <>
                              <div className="w-3 h-3 mr-1 animate-spin rounded-full border-2 border-white border-t-transparent" />
                              Canceling...
                            </>
                          ) : (
                            "Yes, Cancel"
                          )}
                        </Button>
                        <Button
                          onClick={() => setShowCancelConfirm(false)}
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          disabled={isCanceling}
                        >
                          No
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="pt-2 border-t">
                    {/* Forfeit option for waiting player */}
                    <p className="text-xs text-muted-foreground mb-2">
                      Don't want to wait?
                    </p>
                    <Button
                      onClick={() => setShowCancelConfirm(true)}
                      variant="outline"
                      size="sm"
                      className="text-red-600 border-red-200 hover:bg-red-50"
                    >
                      <Flag className="w-3 h-3 mr-1" />
                      Cancel Game
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="p-4 bg-green-50 rounded-lg">
                  <Users className="w-8 h-8 mx-auto mb-2 text-green-600" />
                  <p className="text-sm font-medium text-green-900">
                    Join This Game
                  </p>
                  <p className="text-xs text-green-700 mt-1">
                    Entry fee: {lamportsToSol(entryFee)} SOL
                  </p>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Entry Fee:</span>
                    <span className="font-semibold">
                      {lamportsToUsdc(entryFee)} {USDC.symbol}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Your Color:</span>
                    <span className="font-semibold">Black</span>
                  </div>
                </div>
                <Button
                  onClick={handleJoinGame}
                  disabled={isJoining}
                  className="w-full"
                  size="lg"
                >
                  {isJoining ? (
                    <>
                      <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Joining Game...
                    </>
                  ) : (
                    <>
                      <Users className="w-4 h-4 mr-2" />
                      Join Game ({lamportsToUsdc(entryFee)} {USDC.symbol})
                    </>
                  )}
                </Button>
                <p className="text-xs text-muted-foreground text-center">
                  {`You'll play as Black player against ${truncateWallet(
                    playerWhiteString,
                    8,
                    true
                  )}`}
                </p>
              </>
            )}
          </div>
        ) : gameStatus === GameStatus.InProgress ? (
          <div className="space-y-3">
            <div className="text-center space-y-2">
              <Badge
                variant="outline"
                className="bg-blue-50 text-blue-700 border-blue-200"
              >
                Game In Progress
              </Badge>
              <p className="text-sm text-muted-foreground">
                {isUserAlreadyPlayer
                  ? "You're playing in this game"
                  : "This game is currently being played"}
              </p>
            </div>

            {/* Forfeit button for active players */}
            {isUserAlreadyPlayer && (
              <div className="pt-2 border-t">
                {!showForfeitConfirm ? (
                  <div className="text-center space-y-2">
                    <p className="text-xs text-muted-foreground">
                      Having trouble? You can forfeit the game
                    </p>
                    <Button
                      onClick={() => setShowForfeitConfirm(true)}
                      variant="outline"
                      size="sm"
                      className="text-red-600 border-red-200 hover:bg-red-50"
                    >
                      <Flag className="w-3 h-3 mr-1" />
                      Forfeit Game
                    </Button>
                  </div>
                ) : (
                  <div className="p-3 bg-red-50 rounded-lg border border-red-200">
                    <div className="text-center space-y-3">
                      <div>
                        <Flag className="w-6 h-6 mx-auto mb-2 text-red-600" />
                        <p className="text-sm font-medium text-red-900">
                          Forfeit Game?
                        </p>
                        <p className="text-xs text-red-700 mt-1">
                          You will lose the game and your opponent will win the
                          prize pool.
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          onClick={handleForfeit}
                          disabled={isForfeiting}
                          variant="destructive"
                          size="sm"
                          className="flex-1"
                        >
                          {isForfeiting ? (
                            <>
                              <div className="w-3 h-3 mr-1 animate-spin rounded-full border-2 border-white border-t-transparent" />
                              Forfeiting...
                            </>
                          ) : (
                            "Yes, Forfeit"
                          )}
                        </Button>
                        <Button
                          onClick={() => setShowForfeitConfirm(false)}
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          disabled={isForfeiting}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="text-center space-y-2">
            <Badge variant="outline" className="bg-gray-50">
              Game Completed
            </Badge>
            <p className="text-sm text-muted-foreground">
              This game has finished
            </p>
          </div>
        )}

        {/* Warning for insufficient balance (you can add this logic) */}
        {isWalletConnected &&
          gameStatus === GameStatus.WaitingForPlayer &&
          !isUserAlreadyPlayer && (
            <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                <div className="text-xs text-yellow-800">
                  <p className="font-medium">Make sure you have enough SOL</p>
                  <p>
                    You need at least {lamportsToSol(entryFee)} SOL plus
                    transaction fees to join this game.
                  </p>
                </div>
              </div>
            </div>
          )}
      </CardContent>
    </Card>
  );
}
