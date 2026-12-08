import { GameStatus } from "@checkmate/sdk";
import { isSome } from "@solana/kit";
import type { ChessGameClient } from "./sdk";
import type { TimeControlPreset } from "./time-controls";
import { presetToTimeControl } from "./time-controls";
import { USDC } from "./common";

export interface MatchRequest {
  preset: TimeControlPreset;
  /** USDC units (human readable, e.g. 0.1) */
  stakeUsdc: number;
}

export interface MatchResult {
  gameId: number;
  /** true if we joined an existing open game, false if we created a new one */
  joined: boolean;
}

/**
 * Chess.com style matchmaking, fully on-chain:
 *  1. Look for an open game (WaitingForPlayer) with the same stake and time control.
 *  2. If found -> join it (escrow deposit happens in join_game).
 *  3. Otherwise -> create a new game and wait in the lobby for an opponent.
 */
export async function findOrCreateGame(
  client: ChessGameClient,
  req: MatchRequest
): Promise<MatchResult> {
  const entryFee = BigInt(Math.round(req.stakeUsdc * 10 ** USDC.decimals));

  let openGames;
  try {
    openGames = await client.getGames();
  } catch {
    openGames = [];
  }

  const match = openGames.find((g) => {
    if (g.gameStatus !== GameStatus.WaitingForPlayer) return false;
    if (g.entryFee !== entryFee) return false;
    if (g.playerWhite === (client as any).signer?.address) return false;
    const limit = isSome(g.totalTimeLimitWhite) ? g.totalTimeLimitWhite.value : null;
    const inc = isSome(g.timeIncrement) ? g.timeIncrement.value : null;
    return limit === req.preset.initialTime && inc === req.preset.increment;
  });

  if (match) {
    const res = await client.joinGame(Number(match.gameId));
    if (!res.success) throw new Error(res.error || "Failed to join game");
    return { gameId: Number(match.gameId), joined: true };
  }

  const created = await client.createGame({
    entryFee: req.stakeUsdc,
    timeControl: presetToTimeControl(req.preset) as any,
    allowDrawOffers: true,
  });
  if (!created.success || !created.data) {
    throw new Error(created.error || "Failed to create game");
  }
  return { gameId: created.data.gameId, joined: false };
}
