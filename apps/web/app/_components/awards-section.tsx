"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function AwardsSection() {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold text-foreground">
            Awards
          </CardTitle>
          {/* <button className="text-xs text-primary hover:underline">
            See more ›
          </button> */}
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Coming soon</p>
        {/* <div className="flex gap-2">
          <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-red-500 rounded-full flex items-center justify-center">
            <span className="text-white text-lg">🏆</span>
          </div>
          <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
            <span className="text-white text-lg">⭐</span>
          </div>
          <div className="w-12 h-12 bg-gradient-to-br from-red-400 to-pink-500 rounded-full flex items-center justify-center">
            <span className="text-white text-lg">🎯</span>
          </div>
        </div> */}
      </CardContent>
    </Card>
  );
}
