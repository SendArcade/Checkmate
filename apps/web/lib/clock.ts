import { GameStatus, PlayerColor, type GameAccount } from "@checkmate/sdk";
import { isSome } from "@solana/kit";

export interface ClockState {
  /** remaining milliseconds for white (null = unlimited / casual) */
  whiteMs: number | null;
  blackMs: number | null;
  /** side whose clock is running right now */
  active: PlayerColor | null;
}

function optSeconds(v: { value: number } | null | undefined): number | null {
  return v && isSome(v) ? Number(v.value) : null;
}

function optI64(v: { value: bigint | number } | null | undefined): number | null {
  return v && isSome(v) ? Number(v.value) : null;
}

/**
 * Compute both clocks from the on-chain game account.
 * The program tracks time_used per side plus last_move_at; the side to move
 * keeps accruing time until its next move (validated on-chain in make_move).
 */
export function getClockState(game: GameAccount, nowMs: number): ClockState {
  const limitW = optSeconds(game.totalTimeLimitWhite as any);
  const limitB = optSeconds(game.totalTimeLimitBlack as any);

  if (limitW === null && limitB === null) {
    return { whiteMs: null, blackMs: null, active: null };
  }

  const usedW = Number(game.timeUsedWhite) * 1000;
  const usedB = Number(game.timeUsedBlack) * 1000;

  let elapsed = 0;
  if (game.gameStatus === GameStatus.InProgress) {
    const anchor =
      optI64(game.lastMoveAt as any) ??
      optI64(game.startedAt as any) ??
      Number(game.createdAt);
    elapsed = Math.max(0, nowMs - anchor * 1000);
  }

  const active =
    game.gameStatus === GameStatus.InProgress ? game.currentTurn : null;

  const whiteMs =
    limitW === null
      ? null
      : Math.max(0, limitW * 1000 - usedW - (active === PlayerColor.White ? elapsed : 0));
  const blackMs =
    limitB === null
      ? null
      : Math.max(0, limitB * 1000 - usedB - (active === PlayerColor.Black ? elapsed : 0));

  return { whiteMs, blackMs, active };
}
