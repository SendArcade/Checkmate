"use client";

import { SideNav } from "@/components/lobby/side-nav";
import { PlayPanel } from "@/components/lobby/play-panel";
import { LiveGamesPanel } from "@/components/lobby/live-games-panel";
import { OpenGamesPanel } from "@/components/lobby/open-games-panel";
import { LeaderboardPanel } from "@/components/lobby/leaderboard-panel";

export default function HomePage() {
  return (
    <main className="container mx-auto px-4 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr_320px] gap-6">
        <aside className="hidden lg:block">
          <SideNav />
        </aside>
        <section className="space-y-6">
          <div className="lg:hidden">
            <SideNav />
          </div>
          <PlayPanel />
          <div className="lg:hidden">
            <OpenGamesPanel />
          </div>
        </section>
        <aside className="space-y-6">
          <LiveGamesPanel />
          <div className="hidden lg:block">
            <OpenGamesPanel />
          </div>
          <LeaderboardPanel />
        </aside>
      </div>
    </main>
  );
}
