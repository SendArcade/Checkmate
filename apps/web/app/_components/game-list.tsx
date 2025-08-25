"use client";

import { useState, useMemo } from "react";
import { GameStatus } from "@checkmate/sdk";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { useGames } from "@/hooks/use-games";
import { GameListError } from "./game-list-error";
import { GameListItem } from "./game-list-item";
import { GameListSkeleton } from "./game-list-skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ChevronDown, Filter } from "lucide-react";

type GameStatusFilter = GameStatus | "All";

const FILTER_OPTIONS: { value: GameStatusFilter; label: string }[] = [
  { value: "All", label: "All Games" },
  { value: GameStatus.WaitingForPlayer, label: "Waiting for Player" },
  { value: GameStatus.InProgress, label: "In Progress" },
  { value: GameStatus.Finished, label: "Finished" },
  { value: GameStatus.Cancelled, label: "Cancelled" },
];

export function GameList() {
  const [selectedFilter, setSelectedFilter] = useState<GameStatusFilter>(GameStatus.WaitingForPlayer);
  const { data: games, isLoading, isError, refetch } = useGames();

  const filteredGames = useMemo(() => {
    if (!games) return [];
    if (selectedFilter === "All") return games;
    return games.filter(game => game.gameStatus === selectedFilter).sort((a, b) => Number(b.createdAt) - Number(a.createdAt));
  }, [games, selectedFilter]);

  const selectedOption = FILTER_OPTIONS.find(option => option.value === selectedFilter);

  if (isLoading) {
    return <GameListSkeleton />;
  }

  if (isError) {
    return <GameListError onRetry={refetch} />;
  }

  return (
    <Card>
      <CardHeader className="!flex items-center justify-between">
        <CardTitle>
          Games
        </CardTitle>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="gap-2">
              <Filter className="h-4 w-4" />
              {selectedOption?.label}
              <ChevronDown className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            {FILTER_OPTIONS.map((option) => (
              <DropdownMenuItem
                key={option.value}
                onClick={() => setSelectedFilter(option.value)}
                className={selectedFilter === option.value ? "bg-accent" : ""}
              >
                {option.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      
      </CardHeader>

      <div className="p-6">
        {filteredGames.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">
              {selectedFilter === "All" 
                ? "No games found" 
                : `No ${selectedOption?.label.toLowerCase()} games found`
              }
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredGames.map((game) => (
              <GameListItem key={game.gameId.toString()} game={game} onGameClosed={refetch} />
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
