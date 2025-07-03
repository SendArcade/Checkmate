"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Move } from "lucide-react";

interface GameProgressProps {
  moveCount: number;
  fullmoveNumber: number;
  halfmoveClock: number;
}

export function GameProgress({
  moveCount,
  fullmoveNumber,
  halfmoveClock,
}: GameProgressProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Move className="w-5 h-5" />
          Game Progress
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Move Count</p>
            <p className="text-2xl font-bold">{moveCount}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Full Moves</p>
            <p className="text-2xl font-bold">{fullmoveNumber}</p>
          </div>
        </div>

        <div>
          <p className="text-sm text-muted-foreground mb-2">
            50-Move Rule Counter
          </p>
          <Progress value={(halfmoveClock / 50) * 100} className="h-2" />
          <p className="text-xs text-muted-foreground mt-1">
            {halfmoveClock}/50 moves without capture or pawn move
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
