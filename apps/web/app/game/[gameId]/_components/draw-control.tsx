"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Handshake, Clock, CheckCircle, XCircle } from "lucide-react";
import { GameStatus, PlayerColor } from "@/lib/sdk";
import { useGameWallet } from "@/hooks/use-game-wallet";
import { useSdk } from "@/hooks/use-sdk";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { PublicKey } from "@solana/web3.js";
import { toast } from "sonner";

interface DrawControlsProps {
  gameId: number;
  gameStatus: GameStatus;
  allowDrawOffers: boolean;
  drawOfferPending: boolean;
  drawOfferedBy?: PlayerColor;
  drawOfferedAt?: number;
  currentTurn: PlayerColor;
  playerWhite: PublicKey;
  playerBlack?: PublicKey;
  onOfferDraw: () => void;
  onAcceptDraw: () => void;
  onRejectDraw: () => void;
}

const formatTimeAgo = (timestamp: number) => {
  const now = Math.floor(Date.now() / 1000);
  const diffInMinutes = Math.floor((now - timestamp) / 60);

  if (diffInMinutes < 1) return "just now";
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
  return `${Math.floor(diffInMinutes / 1440)}d ago`;
};

export function DrawControls({
  gameId,
  gameStatus,
  allowDrawOffers,
  drawOfferPending,
  drawOfferedBy,
  drawOfferedAt,
  currentTurn,
  playerWhite,
  playerBlack,
  onOfferDraw,
  onAcceptDraw,
  onRejectDraw,
}: DrawControlsProps) {
  const { connected, gameWallet } = useGameWallet();
  const { sdk } = useSdk();
  const { setVisible } = useWalletModal();
  const isWalletConnected = connected && !!gameWallet?.publicKey;

  const [isOffering, setIsOffering] = useState(false);
  const [isAccepting, setIsAccepting] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);

  if (gameStatus !== GameStatus.InProgress || !allowDrawOffers) {
    return null;
  }

  if (!isWalletConnected || !gameWallet.publicKey) {
    return null;
  }

  const userWalletString = gameWallet.publicKey;
  const playerWhiteString = playerWhite.toBase58();
  const playerBlackString = playerBlack?.toBase58();

  const isUserWhite = userWalletString === playerWhiteString;
  const isUserBlack = userWalletString === playerBlackString;
  const isUserPlayer = isUserWhite || isUserBlack;

  if (!isUserPlayer) {
    return null;
  }

  const userColor = isUserWhite ? PlayerColor.White : PlayerColor.Black;
  const isUserTurn = currentTurn === userColor;
  console.log("xxx", drawOfferedBy, userColor);

  const handleOfferDraw = async () => {
    setIsOffering(true);
    const id = toast.loading("Offering draw...");
    try {
      const result = await sdk.offerDraw({ gameId });
      console.log("Claim result:", result.signature);
      onOfferDraw();

      toast.success("Draw offered successfully", {
        id,
        description: "Your draw offer has been sent.",
      });
    } catch (error) {
      console.error("Failed to offer draw:", error);
      toast.error("Failed to offer draw", {
        id,
        description: "There was an error offering the draw. Please try again.",
      });
    } finally {
      setIsOffering(false);
    }
  };

  const handleAcceptDraw = async () => {
    setIsAccepting(true);
    const id = toast.loading("Accepting draw...");
    try {
      const result = await sdk.acceptDraw({ gameId });
      console.log("result:", result.signature);
      onAcceptDraw();

      toast.success("Draw accepted successfully", {
        id,
        description: "You have accepted the draw offer.",
      });
    } catch (error) {
      console.error("Failed to accept draw:", error);
      toast.error("Failed to accept draw", {
        id,
        description: "There was an error accepting the draw. Please try again.",
      });
    } finally {
      setIsAccepting(false);
    }
  };

  const handleRejectDraw = async () => {
    setIsRejecting(true);
    const id = toast.loading("Rejecting draw...");
    try {
      const result = await sdk.rejectDraw({ gameId });
      console.log("result:", result.signature);
      onRejectDraw();
      toast.success("Draw rejected successfully", {
        id,
        description: "You have rejected the draw offer.",
      });
    } catch (error) {
      console.error("Failed to reject draw:", error);
      toast.error("Failed to reject draw", {
        id,
        description: "There was an error rejecting the draw. Please try again.",
      });
    } finally {
      setIsRejecting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Handshake className="w-5 h-5" />
          Draw Offers
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {drawOfferPending ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Badge
                variant="outline"
                className="bg-blue-50 text-blue-700 border-blue-200"
              >
                <Clock className="w-3 h-3 mr-1" />
                Draw Offer Pending
              </Badge>
              {drawOfferedAt && (
                <span className="text-xs text-muted-foreground">
                  {formatTimeAgo(drawOfferedAt)}
                </span>
              )}
            </div>

            <div className="text-sm">
              <p className="font-medium">
                {drawOfferedBy === PlayerColor.White ? "White" : "Black"} player
                offered a draw
              </p>
              <p className="text-muted-foreground">
                {drawOfferedBy === userColor
                  ? "You offered a draw. Waiting for opponent's response."
                  : "Your opponent offered a draw. You can accept or reject."}
              </p>
            </div>

            {drawOfferedBy !== userColor && (
              <div className="flex gap-2">
                <Button
                  onClick={handleAcceptDraw}
                  disabled={isAccepting || isRejecting}
                  className="flex-1"
                  variant="default"
                >
                  {isAccepting ? (
                    <>
                      <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Accepting...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Accept Draw
                    </>
                  )}
                </Button>
                <Button
                  onClick={handleRejectDraw}
                  disabled={isAccepting || isRejecting}
                  className="flex-1"
                  variant="outline"
                >
                  {isRejecting ? (
                    <>
                      <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-gray-600 border-t-transparent" />
                      Rejecting...
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 mr-2" />
                      Reject Draw
                    </>
                  )}
                </Button>
              </div>
            )}

            {drawOfferedBy === userColor && (
              <div className="text-center">
                <p className="text-xs text-muted-foreground">
                  You can continue playing while waiting for a response
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {isUserTurn
                ? "You can offer a draw to your opponent"
                : "You can offer a draw when it's your turn or anytime during the game"}
            </p>
            <Button
              onClick={handleOfferDraw}
              disabled={isOffering}
              className="w-full"
              variant="outline"
            >
              {isOffering ? (
                <>
                  <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-gray-600 border-t-transparent" />
                  Offering Draw...
                </>
              ) : (
                <>
                  <Handshake className="w-4 h-4 mr-2" />
                  Offer Draw
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
