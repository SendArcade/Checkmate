"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "lucide-react";

interface GameTimelineProps {
  createdAt: number;
  startedAt?: number | null;
  lastMoveAt?: number | null;
  finishedAt?: number | null;
}

const formatTimestamp = (timestamp: number) => {
  return new Date(timestamp * 1000).toLocaleString();
};

export function GameTimeline({
  createdAt,
  startedAt,
  lastMoveAt,
  finishedAt,
}: GameTimelineProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          Timeline
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div>
          <p className="text-muted-foreground">Created</p>
          <p className="font-semibold">{formatTimestamp(createdAt)}</p>
        </div>
        {startedAt && (
          <div>
            <p className="text-muted-foreground">Started</p>
            <p className="font-semibold">{formatTimestamp(startedAt)}</p>
          </div>
        )}
        {lastMoveAt && (
          <div>
            <p className="text-muted-foreground">Last Move</p>
            <p className="font-semibold">{formatTimestamp(lastMoveAt)}</p>
          </div>
        )}
        {finishedAt && (
          <div>
            <p className="text-muted-foreground">Finished</p>
            <p className="font-semibold">{formatTimestamp(finishedAt)}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
