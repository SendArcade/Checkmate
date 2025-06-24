"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Users, RefreshCw } from "lucide-react";
import { useGames } from "@/hooks/use-games";
import { GameStatus } from "@/lib/sdk";
import WalletButton from "./wallet-button";
import CreateGameDialog from "./create-game-dialog";
import GameCard from "./game-card";

export default function HomePageView() {
  const { data: gameList = [], refetch, isLoading, error } = useGames();

  console.log("Game List:", gameList);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Header */}
          <div className="lg:w-1/3">
            <div className="sticky top-8">
              <div className="text-center lg:text-left mb-8">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h1 className="text-4xl font-bold text-white mb-2">
                      Solana Chess
                    </h1>
                    <p className="text-slate-300 text-lg">
                      Play chess, earn SOL
                    </p>
                  </div>
                  <div className="hidden lg:block">
                    <WalletButton />
                  </div>
                </div>

                {/* Mobile wallet button */}
                <div className="lg:hidden mb-4">
                  <WalletButton />
                </div>
              </div>

              <div className="space-y-4">
                <CreateGameDialog onClose={() => {}} />

                <Button
                  onClick={refetch}
                  variant="outline"
                  className="w-full border-slate-600 text-slate-300 hover:bg-slate-800"
                  disabled={isLoading}
                >
                  <RefreshCw
                    className={`w-4 h-4 mr-2 ${
                      isLoading ? "animate-spin" : ""
                    }`}
                  />
                  Refresh Games
                </Button>
              </div>

              <div className="mt-8 p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <h3 className="text-white font-semibold mb-2">Quick Stats</h3>
                <div className="space-y-2 text-sm text-slate-300">
                  <div className="flex justify-between">
                    <span>Active Games:</span>
                    <span>
                      {
                        gameList.filter(
                          (g) => g.gameStatus === GameStatus.WaitingForPlayer
                        ).length
                      }
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>In Progress:</span>
                    <span>
                      {
                        gameList.filter(
                          (g) => g.gameStatus === GameStatus.InProgress
                        ).length
                      }
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Games List */}

          {isLoading ? (
            <div className="lg:w-2/3 text-white font-bold text-center">
              Loading games...
            </div>
          ) : (
            <div className="lg:w-2/3">
              {error && (
                <div className="bg-red-900/50 border border-red-700 text-red-200 px-4 py-3 rounded-lg mb-6">
                  {error.message}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                {gameList.length === 0 ? (
                  <Card className="bg-slate-800/50 border-slate-700">
                    <CardContent className="p-8 text-center">
                      <Users className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                      <p className="text-slate-300 text-lg">No active games</p>
                      <p className="text-slate-500">
                        Create a new game to get started!
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  gameList.map((game) => (
                    <GameCard
                      key={game.gameId}
                      game={game}
                      onGameClosed={refetch}
                    />
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
