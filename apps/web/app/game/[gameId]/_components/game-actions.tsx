"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { WalletConnectButton } from "@/components/wallet-connect-button";
import { Wallet, Users, Play, Flag } from "lucide-react";
import { GameStatus } from "@/lib/sdk";
import { useWallet } from "@/hooks/use-game-wallet";
import { useSdk } from "@/hooks/use-sdk";
import { toast } from "sonner";
import { lamportsToUsdc, truncateWallet } from "@/lib/utils";
import { Address } from "@solana/kit";
import { USDC } from "@/lib/common";
import { useLogin } from "@privy-io/react-auth";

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
  const { ready, authenticated, wallet } = useWallet();
  const { login } = useLogin();
  const { sdk } = useSdk();
  const isWalletConnected = authenticated && !!wallet?.address;
  const disableLogin = !ready || (ready && authenticated);

  const [isJoining, setIsJoining] = useState(false);
  const [isForfeiting, setIsForfeiting] = useState(false);
  const [showForfeitConfirm, setShowForfeitConfirm] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [isCanceling, setIsCanceling] = useState(false);

  const handleJoinGame = async () => {
    setIsJoining(true);
    const id = toast.loading("Joining...");
    try {
      const result = await sdk.joinGame(gameId);
      console.log("result:", result.signature);

      if (result.success) {
        toast.success("Game joined successfully!", {
          id,
        });
      } else {
        toast.error("Failed to join game. Please try again.", {
          id,
          description: result.error || "Unknown error",
        });
      }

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

  const userWalletString = wallet?.address.toString();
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
            <div className="p-4 rounded-lg">
              <Wallet className="w-8 h-8 mx-auto mb-2" />
              <p className="text-sm font-medium">Connect Your Wallet</p>
              <p className="text-xs text-muted-foreground mt-1">
                Connect your wallet to join games and interact with the platform
              </p>
            </div>
            <Button onClick={login} size="lg" disabled={disableLogin}>
              Connect Wallet
            </Button>
          </div>
        ) : gameStatus === GameStatus.WaitingForPlayer ? (
          <div className="space-y-3">
            {isUserAlreadyPlayer ? (
              <div className="text-center space-y-2">
                <Badge variant="default">
                  <Users className="w-3 h-3 mr-1" />
                  You're in this game
                </Badge>
                <p className="text-sm text-muted-foreground">
                  Waiting for another player to join...
                </p>

                {showCancelConfirm ? (
                  <div className="p-3 rounded-lg bg-background border border-destructive">
                    <div className="text-center space-y-3">
                      <div>
                        <Flag className="w-6 h-6 mx-auto mb-2 text-destructive-foreground" />
                        <p className="text-sm font-medium text-destructive-foreground">
                          Cancel this game?
                        </p>
                        <p className="text-xs text-destructive-foreground mt-1">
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
                              <div className="w-3 h-3 mr-1 animate-spin rounded-full border-2 border-destructive-foreground border-t-transparent" />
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
                    <p className="text-xs text-muted-foreground mb-2">
                      Don't want to wait?
                    </p>
                    <Button
                      onClick={() => setShowCancelConfirm(true)}
                      variant="outline"
                      size="sm"
                      className="text-destructive-foreground border-destructive hover:bg-destructive hover:text-destructive-foreground"
                    >
                      <Flag className="w-3 h-3 mr-1" />
                      Cancel Game
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="p-4 bg-background rounded-lg border border-border text-center">
                  <Users className="w-8 h-8 mx-auto mb-2" />
                  <p className="text-sm font-medium">Join This Game</p>
                  <p className="text-xs mt-1">
                    Entry fee:{" "}
                    {entryFee === 0
                      ? "Free"
                      : `${lamportsToUsdc(entryFee)} ${USDC.symbol}`}
                  </p>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Entry Fee:</span>
                    <span className="font-semibold">
                      {entryFee === 0
                        ? "Free"
                        : `${lamportsToUsdc(entryFee)} ${USDC.symbol}`}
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
                      Join Game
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
              <Badge variant="default">Game In Progress</Badge>
              <p className="text-sm text-muted-foreground">
                {isUserAlreadyPlayer
                  ? "You're playing in this game"
                  : "This game is currently being played"}
              </p>
            </div>

            {isUserAlreadyPlayer && (
              <div className="pt-2 border-t">
                {!showForfeitConfirm ? (
                  <div className="text-center space-y-2">
                    <p className="text-xs text-muted-foreground">
                      Having trouble? You can forfeit the game
                    </p>
                    <Button
                      onClick={() => setShowForfeitConfirm(true)}
                      variant="destructive"
                      size="sm"
                    >
                      <Flag className="w-3 h-3 mr-1" />
                      Forfeit Game
                    </Button>
                  </div>
                ) : (
                  <div className="p-3 rounded-lg bg-background border border-destructive">
                    <div className="text-center space-y-3">
                      <div>
                        <Flag className="w-6 h-6 mx-auto mb-2 text-destructive-foreground" />
                        <p className="text-sm font-medium text-destructive-foreground">
                          Forfeit Game?
                        </p>
                        <p className="text-xs text-destructive-foreground mt-1">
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
                              <div className="w-3 h-3 mr-1 animate-spin rounded-full border-2 border-destructive-foreground border-t-transparent" />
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
            <Badge variant="default">Game Completed</Badge>
            <p className="text-sm text-muted-foreground">
              This game has finished
            </p>
          </div>
        )}

        {/* {isWalletConnected &&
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
          )} */}
      </CardContent>
    </Card>
  );
}
