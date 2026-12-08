"use client";

import { PlayerColor, type GameAccount } from "@checkmate/sdk";
import { isSome } from "@solana/kit";
import { Identicon } from "@/components/identicon";
import { PlayerLink } from "@/components/player-link";
import { Clock } from "./clock";
import { capturedPieces, materialDiff, pieceGlyph } from "@/lib/chess";

export function PlayerCard({
  game,
  color,
  address,
  isYou,
}: {
  game: GameAccount;
  color: PlayerColor;
  address: string | null;
  isYou?: boolean;
}) {
  const { byWhite, byBlack } = capturedPieces(game.boardState);
  const diff = materialDiff(game.boardState);

  // pieces this player captured + material advantage display
  const captured = color === PlayerColor.White ? byWhite : byBlack;
  const advantage =
    diff === 0 ? 0 : (color === PlayerColor.White ? diff : -diff);

  return (
    <div className="flex items-center gap-3 rounded-lg bg-chess-navy-light border border-border px-3 py-2">
      {address ? (
        <>
          <Identicon address={address} size={36} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <PlayerLink address={address} showAvatar={false} className="font-medium text-white" />
              {isYou && (
                <span className="text-[10px] uppercase font-bold bg-primary/20 text-primary px-1.5 py-0.5 rounded">
                  you
                </span>
              )}
            </div>
            <div className="text-xs text-muted-foreground h-4">
              {captured.length > 0 && (
                <span className="tracking-tight">
                  {captured.map((c, i) => (
                    <span key={i} className="text-sm leading-none">
                      {pieceGlyph(c)}
                    </span>
                  ))}
                  {advantage > 0 && (
                    <span className="ml-1 text-primary font-semibold">+{advantage}</span>
                  )}
                </span>
              )}
            </div>
          </div>
          <Clock game={game} color={color} />
        </>
      ) : (
        <div className="flex-1 py-1 text-sm text-muted-foreground">
          Waiting for opponent…
        </div>
      )}
    </div>
  );
}

export function playerColorOf(game: GameAccount, address: string | null | undefined): PlayerColor | null {
  if (!address) return null;
  if (game.playerWhite === address) return PlayerColor.White;
  if (isSome(game.playerBlack) && game.playerBlack.value === address) return PlayerColor.Black;
  return null;
}
