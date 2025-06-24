"use client";

import { useParams } from "next/navigation";
import GameDetailView from "./_components/game-detail-view";

export default function GamePage() {
  const params = useParams();
  const gameId = params.gameId as string;

  return <GameDetailView gameId={gameId} />;
}
