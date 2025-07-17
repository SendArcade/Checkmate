"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { lamportsToSol } from "@/lib/utils";
import { Coins } from "lucide-react";

const platformFeePercentage = 5

interface FinancialDetailsProps {
  entryFee: number;
  totalPrizePool: number;
  // platformFeePercentage: number;
}

export function FinancialDetails({
  entryFee,
  totalPrizePool,
  // platformFeePercentage,
}: FinancialDetailsProps) {
  const platformFee = (totalPrizePool * platformFeePercentage) / 100;
  const winnerPrize = totalPrizePool - platformFee;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Coins className="w-5 h-5" />
          Financial Details
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Entry Fee (each)</span>
          <span className="font-semibold">{lamportsToSol(entryFee)} SOL</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Total Pool</span>
          <span className="font-semibold">
            {lamportsToSol(totalPrizePool)} SOL
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">
            Platform Fee ({platformFeePercentage}%)
          </span>
          <span className="font-semibold">
            {lamportsToSol(platformFee)} SOL
          </span>
        </div>
        <Separator />
        <div className="flex justify-between text-lg">
          <span className="font-semibold">Winner Prize</span>
          <span className="font-bold text-green-600">
            {lamportsToSol(winnerPrize)} SOL
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
