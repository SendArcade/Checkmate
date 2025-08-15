const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export interface Game {
  pubkey: string;
  gameId: string;
  integratorId: string;
  creator: string;
  opponent?: string;
  state: string;
  gameResult?: string;
  boardState: any;
  moves: number;
  poolAmount: string;
  entryFee: string;
  currentTurn: string;
  winner?: string;
  tokenMint: string;
  ratedGame: boolean;
  createdAt: string;
  startedAt?: string;
  finishedAt?: string;
  lastMoveAt?: string;
  castlingRights: any;
  lastMove?: any;
}

export interface GamesListResponse {
  games: Game[];
  total: number;
  limit: number;
  offset: number;
}

export interface GameFilters {
  limit?: number;
  page?: number;
  state?:
    | "WaitingForPlayer"
    | "InProgress"
    | "Finished"
    | "Cancelled"
    | "Disputed"
    | "TimedOut";
  player?: string;
  from?: string;
  to?: string;
  sort?: "created_at" | "pool_amount" | "move_count";
  order?: "asc" | "desc";
}

export async function getGames(
  filters: GameFilters = {}
): Promise<GamesListResponse> {
  const searchParams = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      searchParams.append(key, value.toString());
    }
  });

  const url = `${API_BASE_URL}/api/games${
    searchParams.toString() ? `?${searchParams.toString()}` : ""
  }`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch games: ${response.statusText}`);
  }

  return response.json();
}

export async function getGame(gameId: string): Promise<Game> {
  const url = `${API_BASE_URL}/api/games/${gameId}`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error("Game not found");
    }
    throw new Error(`Failed to fetch game: ${response.statusText}`);
  }

  return response.json();
}

// // Helper functions for common use cases
// export async function getGamesByPlayer(playerAddress: string, filters: Omit<GameFilters, 'player') = {}): Promise<GamesListResponse> {
//   return getGames({ ...filters, player: playerAddress });
// }

// export async function getActiveGames(filters: Omit<GameFilters, 'state'> = {}): Promise<GamesListResponse> {
//   return getGames({ ...filters, state: 'InProgress' });
// }

// export async function getWaitingGames(filters: Omit<GameFilters, 'state'> = {}): Promise<GamesListResponse> {
//   return getGames({ ...filters, state: 'WaitingForPlayer' });
// }

// export async function getFinishedGames(filters: Omit<GameFilters, 'state'> = {}): Promise<GamesListResponse> {
//   return getGames({ ...filters, state: 'Finished' });
// }
