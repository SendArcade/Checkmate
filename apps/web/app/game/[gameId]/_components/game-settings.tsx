"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Timer } from "lucide-react";
import { formatDuration } from "@/lib/game";

interface GameSettingsProps {
  moveTimeLimit: number | null;
  allowDrawOffers: boolean;
}

export function GameSettings({
  moveTimeLimit,
  allowDrawOffers,
}: GameSettingsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Timer className="w-5 h-5" />
          Game Settings
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Time per Move</span>
          <span className="font-semibold">
            {moveTimeLimit ? formatDuration(moveTimeLimit) : "No limit"}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Draw Offers</span>
          <span className="font-semibold">
            {allowDrawOffers ? "Allowed" : "Not allowed"}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
