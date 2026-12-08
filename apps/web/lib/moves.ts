import { fetchEncodedAccount, type Rpc, type Address, type GetAccountInfoApi } from "@solana/kit";
import { getGameAccountPDA, getMoveHistoryPDA, getMoveHistoryDecoder } from "@checkmate/sdk";
import type { OnchainMove } from "./chess";

/**
 * Fetch and decode the on-chain MoveHistory account for a game.
 * Layout (zero-copy): [game_account][history_bump][pad][move_count][pad][moves: ChessMove[MAX]]
 */
export async function fetchMoveHistory(
  rpc: Rpc<GetAccountInfoApi>,
  integratorId: Address,
  gameId: bigint | number
): Promise<OnchainMove[]> {
  const [gamePDA] = await getGameAccountPDA(integratorId, BigInt(gameId));
  const [moveHistoryPDA] = await getMoveHistoryPDA(gamePDA);

  const account = await fetchEncodedAccount(rpc, moveHistoryPDA);
  if (!account.exists) return [];

  const decoded = getMoveHistoryDecoder().decode(account.data);
  const count = Number(decoded.moveCount);
  const moves: OnchainMove[] = [];
  for (let i = 0; i < count && i < decoded.moves.length; i++) {
    const m = decoded.moves[i]!;
    moves.push({
      fromSquare: Number(m.fromSquare),
      toSquare: Number(m.toSquare),
      promotionPiece: m.promotionPiece === 255 ? null : Number(m.promotionPiece),
      capturedPiece: m.capturedPiece === 255 || m.capturedPiece === 0 ? null : Number(m.capturedPiece),
      specialMove: Number(m.specialMove),
      timestamp: m.timestamp,
    });
  }
  return moves;
}
