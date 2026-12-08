// Time control presets (chess.com style) mapped to the on-chain TimeControl struct
import { isSome } from "@solana/kit";

export type TimeControlCategory = "Bullet" | "Blitz" | "Rapid";

export interface TimeControlPreset {
  id: string;
  category: TimeControlCategory;
  /** base time in seconds */
  initialTime: number;
  /** increment per move in seconds */
  increment: number;
  /** chess.com style label, e.g. "3 | 2" */
  label: string;
}

export const TIME_CONTROLS: TimeControlPreset[] = [
  { id: "1+0", category: "Bullet", initialTime: 60, increment: 0, label: "1 | 0" },
  { id: "2+1", category: "Bullet", initialTime: 120, increment: 1, label: "2 | 1" },
  { id: "3+0", category: "Blitz", initialTime: 180, increment: 0, label: "3 | 0" },
  { id: "3+2", category: "Blitz", initialTime: 180, increment: 2, label: "3 | 2" },
  { id: "5+0", category: "Blitz", initialTime: 300, increment: 0, label: "5 | 0" },
  { id: "10+0", category: "Rapid", initialTime: 600, increment: 0, label: "10 | 0" },
  { id: "15+10", category: "Rapid", initialTime: 900, increment: 10, label: "15 | 10" },
];

export function getTimeControlPreset(id: string): TimeControlPreset | undefined {
  return TIME_CONTROLS.find((t) => t.id === id);
}

/** Stake options in USDC (human units). 0 = free game. */
export interface StakeOption {
  label: string;
  /** USDC units (6 decimals on-chain) */
  usdc: number;
}

export const STAKE_OPTIONS: StakeOption[] = [
  { label: "Free", usdc: 0 },
  { label: "0.01 USDC", usdc: 0.01 },
  { label: "0.1 USDC", usdc: 0.1 },
  { label: "1 USDC", usdc: 1 },
];

/** Convert a preset to the on-chain TimeControl argument (codama shape). */
export function presetToTimeControl(preset: TimeControlPreset) {
  return {
    initialTime: preset.initialTime,
    increment: preset.increment,
    moveTimeLimit: null,
  };
}

/** Short label for a game account's time control, e.g. "3 | 2" or "Casual". */
export function timeControlLabel(game: {
  totalTimeLimitWhite?: { __option: "Some"; value: number } | { __option: "None" } | null;
  timeIncrement?: { __option: "Some"; value: number } | { __option: "None" } | null;
}): string {
  const initial =
    game.totalTimeLimitWhite && isSome(game.totalTimeLimitWhite)
      ? game.totalTimeLimitWhite.value
      : null;
  if (initial === null) return "Casual";
  const inc =
    game.timeIncrement && isSome(game.timeIncrement) ? game.timeIncrement.value : 0;
  return `${Math.floor(initial / 60)} | ${inc}`;
}
