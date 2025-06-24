"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Users, Copy, CheckCircle, XCircle } from "lucide-react";

interface PlayersInfoProps {
  playerWhite: string;
  playerBlack: string | null;
  playerWhiteDeposited: boolean;
  playerBlackDeposited: boolean;
  timeUsedWhite: number;
  timeUsedBlack: number;
  totalTimeLimitWhite: number | null;
  totalTimeLimitBlack: number | null;
}

const formatAddress = (address: string) =>
  `${address.slice(0, 8)}...${address.slice(-8)}`;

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

const copyToClipboard = (text: string) => {
  navigator.clipboard.writeText(text);
};

export function PlayersInfo({
  playerWhite,
  playerBlack,
  playerWhiteDeposited,
  playerBlackDeposited,
  timeUsedWhite,
  timeUsedBlack,
  totalTimeLimitWhite,
  totalTimeLimitBlack,
}: PlayersInfoProps) {
  const [copiedAddress, setCopiedAddress] = useState<string | null>(null);

  const handleCopyAddress = (address: string) => {
    copyToClipboard(address);
    setCopiedAddress(address);
    setTimeout(() => setCopiedAddress(null), 2000);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="w-5 h-5" />
          Players
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* White Player */}
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <Avatar className="w-10 h-10">
              <AvatarFallback className="bg-blue-100 text-blue-700">
                W
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <p className="font-semibold">White Player</p>
              <div className="flex items-center gap-2">
                <p className="text-sm text-muted-foreground">
                  {formatAddress(playerWhite)}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleCopyAddress(playerWhite)}
                  className="h-6 w-6 p-0"
                >
                  {copiedAddress === playerWhite ? (
                    <CheckCircle className="w-3 h-3 text-green-600" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </Button>
              </div>
            </div>
            {playerWhiteDeposited ? (
              <CheckCircle className="w-5 h-5 text-green-600" />
            ) : (
              <XCircle className="w-5 h-5 text-red-600" />
            )}
          </div>

          {totalTimeLimitWhite && (
            <div className="ml-13">
              <p className="text-xs text-muted-foreground mb-1">Time Used</p>
              <Progress
                value={(timeUsedWhite / totalTimeLimitWhite) * 100}
                className="h-2"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {formatDuration(timeUsedWhite)} /{" "}
                {formatDuration(totalTimeLimitWhite)}
              </p>
            </div>
          )}
        </div>

        <Separator />

        {/* Black Player */}
        <div className="space-y-2">
          {playerBlack ? (
            <>
              <div className="flex items-center gap-3">
                <Avatar className="w-10 h-10">
                  <AvatarFallback className="bg-purple-100 text-purple-700">
                    B
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="font-semibold">Black Player</p>
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-muted-foreground">
                      {formatAddress(playerBlack)}
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopyAddress(playerBlack)}
                      className="h-6 w-6 p-0"
                    >
                      {copiedAddress === playerBlack ? (
                        <CheckCircle className="w-3 h-3 text-green-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </Button>
                  </div>
                </div>
                {playerBlackDeposited ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-600" />
                )}
              </div>

              {totalTimeLimitBlack && (
                <div className="ml-13">
                  <p className="text-xs text-muted-foreground mb-1">
                    Time Used
                  </p>
                  <Progress
                    value={(timeUsedBlack / totalTimeLimitBlack) * 100}
                    className="h-2"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatDuration(timeUsedBlack)} /{" "}
                    {formatDuration(totalTimeLimitBlack)}
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center gap-3">
              <Avatar className="w-10 h-10">
                <AvatarFallback className="bg-gray-100 text-gray-400">
                  <Users className="w-5 h-5" />
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-semibold text-muted-foreground">
                  Waiting for opponent
                </p>
                <p className="text-sm text-muted-foreground">
                  Game will start when player joins
                </p>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
