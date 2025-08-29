"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const stats = [
  { name: "Bullet", rating: 1298, icon: "🏆", trend: "down" },
  { name: "Blitz", rating: 1668, icon: "⚡", trend: "up" },
  { name: "Rapid", rating: 1815, icon: "🟢", trend: "up" },
  { name: "Daily", rating: 1303, icon: "⭐", trend: "down" },
  { name: "Puzzles", rating: 2171, icon: "🧩", trend: "up" },
  { name: "Puzzle rush", rating: 51, icon: "🧩", trend: "down" },
  { name: "Chess960", rating: 1923, icon: "960", trend: "up" },
  { name: "Crazyhouse", rating: 748, icon: "🔵", trend: "down" },
  { name: "Bughouse", rating: 1234, icon: "♠", trend: "up" },
];

export function StatsPanel() {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold text-foreground">
          LEADERBOARD
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {stats.map((stat, index) => (
          <div key={index} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm">{stat.icon}</span>
              <span className="text-sm text-foreground">{stat.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-foreground">
                {stat.rating}
              </span>
              <span
                className={`text-xs ${
                  stat.trend === "up" ? "text-primary" : "text-destructive"
                }`}
              >
                {stat.trend === "up" ? "▲" : "▼"}
              </span>
            </div>
          </div>
        ))}

        {/* Performance Graph Placeholder */}
        <div className="mt-4 h-20 bg-muted rounded flex items-center justify-center">
          <span className="text-xs text-muted-foreground">
            Performance Graph
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
