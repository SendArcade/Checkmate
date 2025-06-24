"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { GameAccountData } from "@/lib/sdk";
import { Shield } from "lucide-react";

interface GameStateDetailsProps {
  castlingRights: GameAccountData["castlingRights"];
  kingWhiteSquare: number;
  kingBlackSquare: number;
  enPassantSquare?: number;
}

const squareToAlgebraic = (square: number) => {
  const file = String.fromCharCode(97 + (square % 8)); // a-h
  const rank = Math.floor(square / 8) + 1; // 1-8
  return `${file}${rank}`;
};

export function GameStateDetails({
  castlingRights,
  kingWhiteSquare,
  kingBlackSquare,
  enPassantSquare,
}: GameStateDetailsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="w-5 h-5" />
          Game State Details
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <h4 className="font-semibold mb-2">Castling Rights</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="font-medium">White:</p>
              <p
                className={
                  castlingRights.whiteKingside
                    ? "text-green-600"
                    : "text-red-600"
                }
              >
                Kingside: {castlingRights.whiteKingside ? "Available" : "Lost"}
              </p>
              <p
                className={
                  castlingRights.whiteQueenside
                    ? "text-green-600"
                    : "text-red-600"
                }
              >
                Queenside:{" "}
                {castlingRights.whiteQueenside ? "Available" : "Lost"}
              </p>
            </div>
            <div>
              <p className="font-medium">Black:</p>
              <p
                className={
                  castlingRights.blackKingside
                    ? "text-green-600"
                    : "text-red-600"
                }
              >
                Kingside: {castlingRights.blackKingside ? "Available" : "Lost"}
              </p>
              <p
                className={
                  castlingRights.blackQueenside
                    ? "text-green-600"
                    : "text-red-600"
                }
              >
                Queenside:{" "}
                {castlingRights.blackQueenside ? "Available" : "Lost"}
              </p>
            </div>
          </div>
        </div>

        <Separator />

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="font-medium">King Positions</p>
            <p>White King: {squareToAlgebraic(kingWhiteSquare)}</p>
            <p>Black King: {squareToAlgebraic(kingBlackSquare)}</p>
          </div>
          <div>
            <p className="font-medium">En Passant</p>
            <p>
              {enPassantSquare
                ? squareToAlgebraic(enPassantSquare)
                : "Not available"}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
