"use client";
import { AwardsSection } from "./_components/awards-section";
import { GameList } from "./_components/game-list";
import { PlayNow } from "./_components/play-now";
import { StatsPanel } from "./_components/stats-panel";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-1 space-y-6">
            <PlayNow />
          </div>

          <div className="lg:col-span-2 space-y-6">
            <GameList />
          </div>

          <div className="lg:col-span-1 space-y-6">
            <StatsPanel />
            <AwardsSection />
          </div>
        </div>
      </main>
    </div>
  );
}
