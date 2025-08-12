import { db } from '@/db/client';
import { games, GameStatus } from '@/db/schema';
import { GameStatus as GameStatusEnum } from '@/generated';
import { paginatedQueryRequestDtoSchema } from '@/shared/api/paginated-query.request.dto';
import { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import { Type } from '@sinclair/typebox';
import { eq, and, or, desc, asc, sql, like, gte, lte, SQL } from 'drizzle-orm';
import {
  FastifyInstance,
  FastifyBaseLogger,
  RawReplyDefaultExpression,
  RawRequestDefaultExpression,
  RawServerDefault,
} from 'fastify';

// Game state filter schema
const gameFilterSchema = Type.Object({
  ...paginatedQueryRequestDtoSchema.properties,
  state: Type.Optional(
    Type.String({
      enum: [
        GameStatusEnum.WaitingForPlayer,
        GameStatusEnum.InProgress,
        GameStatusEnum.Finished,
        GameStatusEnum.Cancelled,
        GameStatusEnum.Disputed,
        GameStatusEnum.TimedOut,
      ],
      description: 'Filter games by state',
    }),
  ),
  player: Type.Optional(
    Type.String({
      description: 'Filter games by player (creator OR opponent)',
      pattern: '^[1-9A-HJ-NP-Za-km-z]{32,44}$', // Solana pubkey format
    }),
  ),
  from: Type.Optional(
    Type.String({
      description: 'Filter games created after this date (ISO format)',
      format: 'date-time',
    }),
  ),
  to: Type.Optional(
    Type.String({
      description: 'Filter games created before this date (ISO format)',
      format: 'date-time',
    }),
  ),
  sort: Type.Optional(
    Type.String({
      enum: ['created_at', 'pool_amount', 'move_count'],
      description: 'Sort field',
      default: 'created_at',
    }),
  ),
  order: Type.Optional(
    Type.String({
      enum: ['asc', 'desc'],
      description: 'Sort order',
      default: 'desc',
    }),
  ),
});

// Game response schema
const gameResponseSchema = Type.Object({
  gameId: Type.String(),
  creator: Type.String(),
  opponent: Type.Optional(Type.String()),
  state: Type.String(),
  boardState: Type.Any(),
  moves: Type.Number(),
  poolAmount: Type.String(),
  currentTurn: Type.String(),
  createdAt: Type.String(),
});

// Games list response schema
const gamesListResponseSchema = Type.Object({
  games: Type.Array(gameResponseSchema),
  total: Type.Number(),
  limit: Type.Number(),
  offset: Type.Number(),
});

// // Move response schema
// const moveResponseSchema = Type.Object({
//   moveNumber: Type.Number(),
//   player: Type.String(),
//   from: Type.String(),
//   to: Type.String(),
//   piece: Type.String(),
//   timestamp: Type.String(),
// });

// // Moves list response schema
// const movesListResponseSchema = Type.Object({
//   moves: Type.Array(moveResponseSchema),
// });

// // Helper function to convert square index to algebraic notation
// function indexToAlgebraic(index: number): string {
//   const file = String.fromCharCode(97 + (index % 8)); // 'a' to 'h'
//   const rank = 8 - Math.floor(index / 8); // 8 to 1
//   return `${file}${rank}`;
// }

// // Helper function to get piece name from piece type
// function getPieceName(pieceType: number): string {
//   const pieceMap: Record<number, string> = {
//     1: 'pawn',
//     2: 'knight',
//     3: 'bishop',
//     4: 'rook',
//     5: 'queen',
//     6: 'king',
//   };
//   return pieceMap[pieceType] || 'unknown';
// }

export default async function (
  fastify: FastifyInstance<
    RawServerDefault,
    RawRequestDefaultExpression<RawServerDefault>,
    RawReplyDefaultExpression<RawServerDefault>,
    FastifyBaseLogger,
    TypeBoxTypeProvider
  >,
) {
  // GET /api/games - List games with filtering and pagination
  fastify.get(
    '/api/games',
    {
      schema: {
        querystring: gameFilterSchema,
        response: {
          200: gamesListResponseSchema,
        },
      },
    },
    async (request) => {
      const {
        limit = 20,
        page = 0,
        state,
        player,
        from,
        to,
        sort = 'created_at',
        order = 'desc',
      } = request.query;
      const offset = page * limit;

      // Build query conditions
      const conditions: SQL[] = [];

      if (state) {
        conditions.push(eq(games.gameStatus, state as GameStatus));
      }

      if (player) {
        conditions.push(
          // @ts-expect-error
          or(eq(games.playerWhite, player), eq(games.playerBlack, player)),
        );
      }

      if (from) {
        // @ts-expect-error
        conditions.push(gte(games.createdAt, BigInt(new Date(from).getTime())));
      }

      if (to) {
        // @ts-expect-error
        conditions.push(lte(games.createdAt, BigInt(new Date(to).getTime())));
      }

      let sortField;
      switch (sort) {
        case 'pool_amount':
          sortField = games.totalPrizePool;
          break;
        case 'move_count':
          sortField = games.moveCount;
          break;
        case 'created_at':
        default:
          sortField = games.createdAt;
          break;
      }

      const sortOrder = order === 'asc' ? asc(sortField) : desc(sortField);

      // Execute count query
      const countQuery =
        conditions.length > 0
          ? await db
              .select({ count: sql`count(*)` })
              .from(games)
              .where(and(...conditions))
          : await db.select({ count: sql`count(*)` }).from(games);

      const total = Number(countQuery[0]?.count || 0);

      // Execute main query
      const gamesQuery =
        conditions.length > 0
          ? await db
              .select()
              .from(games)
              .where(and(...conditions))
              .orderBy(sortOrder)
              .limit(limit)
              .offset(offset)
          : await db
              .select()
              .from(games)
              .orderBy(sortOrder)
              .limit(limit)
              .offset(offset);

      // Transform results
      const gamesList = gamesQuery.map((game) => ({
        gameId: game.gameId.toString(),
        creator: game.playerWhite,
        opponent: game.playerBlack || undefined,
        state: game.gameStatus,
        boardState: game.boardState,
        moves: game.moveCount,
        poolAmount: game.totalPrizePool?.toString(),
        currentTurn: game.currentTurn,
        createdAt: new Date(Number(game.createdAt)).toISOString(),
      }));

      return {
        games: gamesList,
        total,
        limit,
        offset,
      } as any;
    },
  );

  //   // GET /api/games/:gameId - Get a specific game
  //   fastify.get('/api/games/:gameId', {
  //     schema: {
  //       params: Type.Object({
  //         gameId: Type.String({
  //           description: 'Game ID',
  //         }),
  //       }),
  //       response: {
  //         200: gameResponseSchema,
  //         404: Type.Object({
  //           message: Type.String(),
  //         }),
  //       },
  //     },
  //   }, async (request, reply) => {
  //     const { gameId } = request.params;

  //     const game = await db.query.games.findFirst({
  //       where: eq(games.gameId, BigInt(gameId)),
  //     });

  //     if (!game) {
  //       reply.code(404);
  //       return { message: 'Game not found' };
  //     }

  //     return {
  //       gameId: game.gameId.toString(),
  //       creator: game.playerWhite,
  //       opponent: game.playerBlack || undefined,
  //       state: game.gameStatus,
  //       boardState: game.boardState,
  //       moves: game.moveCount,
  //       poolAmount: game.totalPrizePool?.toString(),
  //       currentTurn: game.currentTurn,
  //       createdAt: new Date(Number(game.createdAt)).toISOString(),
  //     };
  //   });

  //   // GET /api/games/:gameId/moves - Get moves for a specific game
  //   fastify.get('/api/games/:gameId/moves', {
  //     schema: {
  //       params: Type.Object({
  //         gameId: Type.String({
  //           description: 'Game ID',
  //         }),
  //       }),
  //       response: {
  //         200: movesListResponseSchema,
  //         404: Type.Object({
  //           message: Type.String(),
  //         }),
  //       },
  //     },
  //   }, async (request, reply) => {
  //     const { gameId } = request.params;

  //     // First check if game exists
  //     const game = await db.query.games.findFirst({
  //       where: eq(games.gameId, BigInt(gameId)),
  //     });

  //     if (!game) {
  //       reply.code(404);
  //       return { message: 'Game not found' };
  //     }

  //     // Get the game's pubkey
  //     const gamePubkey = game.pubkey;

  //     // Get all moves for this game
  //     const movesData = await db.select().from(chessMoves)
  //       .where(eq(chessMoves.gamePubkey, gamePubkey))
  //       .orderBy(asc(chessMoves.moveNumber));

  //     // Transform to response format
  //     const moves = movesData.map(move => ({
  //       moveNumber: move.moveNumber,
  //       player: move.playerPubkey,
  //       from: indexToAlgebraic(move.fromSquare),
  //       to: indexToAlgebraic(move.toSquare),
  //       piece: getPieceName(move.pieceMoved),
  //       timestamp: new Date(Number(move.moveTimestamp)).toISOString(),
  //     }));

  //     return { moves };
  //   });
}
