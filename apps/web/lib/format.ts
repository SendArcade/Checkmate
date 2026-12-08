import { GameResult, GameStatus } from "@checkmate/sdk";

export function shortAddress(addr: string, chars = 4): string {
  if (!addr) return "";
  return `${addr.slice(0, chars)}…${addr.slice(-chars)}`;
}

/** entry fee / prize pool are u64 lamports-style amounts of a 6-decimal mint (USDC) */
export function formatTokenAmount(amount: bigint | number | string, decimals = 6): string {
  const value = typeof amount === "bigint" ? amount : BigInt(amount);
  const negative = value < 0n;
  const abs = negative ? -value : value;
  const base = 10n ** BigInt(decimals);
  const whole = abs / base;
  const frac = (abs % base).toString().padStart(decimals, "0").replace(/0+$/, "");
  return `${negative ? "-" : ""}${whole.toString()}${frac ? "." + frac : ""}`;
}

export function formatUsdc(amount: bigint | number | string): string {
  return `${formatTokenAmount(amount, 6)} USDC`;
}

/** ms -> m:ss or h:mm:ss, with tenths under 20s */
export function formatClock(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalSeconds = Math.floor(clamped / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  }
  if (clamped < 20_000) {
    const tenths = Math.floor((clamped % 1000) / 100);
    return `${minutes}:${seconds.toString().padStart(2, "0")}.${tenths}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function formatSeconds(totalSeconds: number): string {
  return formatClock(totalSeconds * 1000);
}

export function resultLabel(status: GameStatus, result: GameResult, winner?: string | null): string {
  switch (result) {
    case GameResult.Checkmate:
      return winner ? "Checkmate" : "Checkmate";
    case GameResult.Stalemate:
      return "Stalemate";
    case GameResult.Resignation:
      return "Resignation";
    case GameResult.TimeOut:
      return "Time out";
    case GameResult.FiftyMoveRule:
      return "50-move rule";
    case GameResult.InsufficientMaterial:
      return "Insufficient material";
    case GameResult.ThreefoldRepetition:
      return "Threefold repetition";
    case GameResult.DrawByAgreement:
      return "Draw by agreement";
    case GameResult.Abandoned:
      return "Abandoned";
    default:
      break;
  }
  if (status === GameStatus.Cancelled) return "Cancelled";
  if (status === GameStatus.TimedOut) return "Time out";
  return "—";
}

export function statusLabel(status: GameStatus): string {
  switch (status) {
    case GameStatus.WaitingForPlayer:
      return "Open";
    case GameStatus.InProgress:
      return "Live";
    case GameStatus.Finished:
      return "Finished";
    case GameStatus.Cancelled:
      return "Cancelled";
    case GameStatus.Disputed:
      return "Disputed";
    case GameStatus.TimedOut:
      return "Time out";
    default:
      return "Unknown";
  }
}

export function formatTimestamp(isoOrMs: string | number | null | undefined): string {
  if (!isoOrMs) return "—";
  const ms = typeof isoOrMs === "number" ? isoOrMs : Date.parse(isoOrMs);
  if (Number.isNaN(ms)) return "—";
  return new Date(ms).toLocaleString();
}
