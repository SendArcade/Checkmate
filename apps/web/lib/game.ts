import { GameAccount, GameStatus } from "@checkmate/sdk";
import { Trophy, Users, Timer, XCircle } from "lucide-react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.extend(relativeTime);
/**
 * Converts a square number to algebraic notation (e.g., e4, a1)
 * @param square - The square number (0-63)
 * @returns The algebraic notation of the square
 */
export const squareToAlgebraic = (square: number) => {
  const file = String.fromCharCode(97 + (square % 8)); // a-h
  const rank = Math.floor(square / 8) + 1; // 1-8
  return `${file}${rank}`;
};

/**
 * Gets the display information for a game status
 * @param status - The game status
 * @returns Object containing label, color, and icon for the status
 */
export const getGameStatusInfo = (status: GameAccount["gameStatus"]) => {
  switch (status) {
    case GameStatus.WaitingForPlayer:
      return {
        label: "Waiting for Player",
        color: "bg-yellow-100 text-yellow-800",
        icon: Users,
      };
    case GameStatus.InProgress:
      return {
        label: "In Progress",
        color: "bg-blue-100 text-blue-800",
        icon: Timer,
      };
    case GameStatus.Finished:
      return {
        label: "Finished",
        color: "bg-green-100 text-green-800",
        icon: Trophy,
      };
    case GameStatus.Cancelled:
      return {
        label: "Abandoned",
        color: "bg-red-100 text-red-800",
        icon: XCircle,
      };
    default:
      return {
        label: "Unknown",
        color: "bg-gray-100 text-gray-800",
        icon: Users,
      };
  }
};

/**
 * Formats a timestamp to a human-readable relative time (e.g., "5m ago")
 * @param timestamp - Unix timestamp in seconds
 * @returns Formatted relative time string
 */
export const formatTimeAgo = (timestamp: number) => {
  // Convert timestamp to milliseconds if it's in seconds
  const timestampMs = timestamp * 1000;
  return dayjs(timestampMs).fromNow();
};

/**
 * Formats a duration in seconds to a human-readable string (e.g., "1h 30m 45s")
 * @param seconds - The duration in seconds
 * @returns Formatted duration string
 */
export const formatDuration = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${secs}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${secs}s`;
  } else {
    return `${secs}s`;
  }
};
