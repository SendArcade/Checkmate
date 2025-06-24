"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Timer } from "lucide-react";

interface GameSettingsProps {
  moveTimeLimit: number | null;
  allowDrawOffers: boolean;
  autoAcceptDraws: boolean;
}

const formatDuration = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${secs}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${secs}s`;
  } else {
    return `${secs}s`;
  }
};

export function GameSettings({
  moveTimeLimit,
  allowDrawOffers,
  autoAcceptDraws,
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
        <div className="flex justify-between">
          <span className="text-muted-foreground">Auto Accept Draws</span>
          <span className="font-semibold">
            {autoAcceptDraws ? "Yes" : "No"}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
