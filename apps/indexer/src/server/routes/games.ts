import { db } from '@/db/client';
import { games, GameStatus, moveHistories } from '@/db/schema';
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

const gameFilterSchema = Type.Object({
  ...paginatedQueryRequestDtoSchema.properties,
  state: Type.Optional(
    Type.String({
      enum: [
        'WaitingForPlayer',
        'InProgress',
        'Finished',
        'Cancelled',
        'Disputed',
        'TimedOut',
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

const gameResponseSchema = Type.Object({
  pubkey: Type.String(),
  gameId: Type.String(),
  integratorId: Type.String(),
  creator: Type.String(),
  opponent: Type.Optional(Type.String()),
  state: Type.String(),
  gameResult: Type.Optional(Type.String()),
  boardState: Type.Any(),
  moves: Type.Number(),
  poolAmount: Type.String(),
  entryFee: Type.String(),
  currentTurn: Type.String(),
  winner: Type.Optional(Type.String()),
  tokenMint: Type.String(),
  ratedGame: Type.Boolean(),
  createdAt: Type.String(),
  startedAt: Type.Optional(Type.String()),
  finishedAt: Type.Optional(Type.String()),
  lastMoveAt: Type.Optional(Type.String()),
  castlingRights: Type.Any(),
  lastMove: Type.Optional(Type.Any()),
});

const gamesListResponseSchema = Type.Object({
  games: Type.Array(gameResponseSchema),
  total: Type.Number(),
  limit: Type.Number(),
  offset: Type.Number(),
});

// Move response schema for move history
const moveResponseSchema = Type.Object({
  moveNumber: Type.Number(),
  player: Type.String(),
  move: Type.Any(), // The actual move data from JSONB
  timestamp: Type.Optional(Type.String()),
});

// Moves list response schema
const movesListResponseSchema = Type.Object({
  moves: Type.Array(moveResponseSchema),
  totalMoves: Type.Number(),
});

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

      const conditions: SQL[] = [];

      if (state) {
        conditions.push(eq(games.gameStatus, state as GameStatus));
      }

      if (player) {
        conditions.push(
          or(
            eq(games.playerWhite, player),
            eq(games.playerBlack, player),
          ) as SQL,
        );
      }

      if (from) {
        conditions.push(
          // @ts-expect-error
          gte(games.createdAt, BigInt(new Date(from).getTime())) as SQL,
        );
      }

      if (to) {
        conditions.push(
          // @ts-expect-error
          lte(games.createdAt, BigInt(new Date(to).getTime())) as SQL,
        );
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

      const countQuery =
        conditions.length > 0
          ? await db
              .select({ count: sql`count(*)` })
              .from(games)
              .where(and(...conditions))
          : await db.select({ count: sql`count(*)` }).from(games);

      const total = Number(countQuery[0]?.count || 0);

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

      const gamesList = gamesQuery.map((game) => ({
        pubkey: game.pubkey,
        gameId: game.gameId.toString(),
        integratorId: game.integratorId,
        creator: game.playerWhite,
        opponent: game.playerBlack || undefined,
        state: game.gameStatus,
        gameResult: game.gameResult || undefined,
        boardState: game.boardState,
        moves: game.moveCount || 0,
        poolAmount: game.totalPrizePool?.toString() || '0',
        entryFee: game.entryFee.toString() || '0',
        currentTurn: game.currentTurn,
        winner: game.winner || undefined,
        tokenMint: game.tokenMint,
        ratedGame: game.ratedGame || false,
        createdAt: new Date(Number(game.createdAt)).toISOString(),
        startedAt: game.startedAt
          ? new Date(Number(game.startedAt)).toISOString()
          : undefined,
        finishedAt: game.finishedAt
          ? new Date(Number(game.finishedAt)).toISOString()
          : undefined,
        lastMoveAt: game.lastMoveAt
          ? new Date(Number(game.lastMoveAt)).toISOString()
          : undefined,
        castlingRights: game.castlingRights,
        lastMove: game.lastMove || undefined,
      }));

      return {
        games: gamesList,
        total,
        limit,
        offset,
      };
    },
  );

  // GET /api/games/:gameId - Get a specific game
  fastify.get(
    '/api/games/:gameId',
    {
      schema: {
        params: Type.Object({
          gameId: Type.String({
            description: 'Game ID',
          }),
        }),
        response: {
          200: gameResponseSchema,
          404: Type.Object({
            message: Type.String(),
          }),
        },
      },
    },
    async (request, reply) => {
      const { gameId } = request.params;

      const game = await db.query.games.findFirst({
        where: eq(games.gameId, Number(gameId)),
      });

      if (!game) {
        reply.code(404);
        return { message: 'Game not found' };
      }

      return {
        pubkey: game.pubkey,
        gameId: game.gameId.toString(),
        integratorId: game.integratorId,
        creator: game.playerWhite,
        opponent: game.playerBlack || undefined,
        state: game.gameStatus,
        gameResult: game.gameResult || undefined,
        boardState: game.boardState,
        moves: game.moveCount || 0,
        poolAmount: game.totalPrizePool?.toString() || '0',
        entryFee: game.entryFee.toString() || '0',
        currentTurn: game.currentTurn,
        winner: game.winner || undefined,
        tokenMint: game.tokenMint,
        ratedGame: game.ratedGame || false,
        createdAt: new Date(Number(game.createdAt)).toISOString(),
        startedAt: game.startedAt
          ? new Date(Number(game.startedAt)).toISOString()
          : undefined,
        finishedAt: game.finishedAt
          ? new Date(Number(game.finishedAt)).toISOString()
          : undefined,
        lastMoveAt: game.lastMoveAt
          ? new Date(Number(game.lastMoveAt)).toISOString()
          : undefined,
        castlingRights: game.castlingRights,
        lastMove: game.lastMove || undefined,
      };
    },
  );

  // // GET /api/games/:gameId/moves - Get moves for a specific game
  // fastify.get('/api/games/:gameId/moves', {
  //   schema: {
  //     params: Type.Object({
  //       gameId: Type.String({
  //         description: 'Game ID',
  //       }),
  //     }),
  //     response: {
  //       200: movesListResponseSchema,
  //       404: Type.Object({
  //         message: Type.String(),
  //       }),
  //     },
  //   },
  // }, async (request, reply) => {
  //   const { gameId } = request.params;

  //   // First check if game exists
  //   const game = await db.query.games.findFirst({
  //     where: eq(games.gameId, BigInt(gameId)),
  //   });

  //   if (!game) {
  //     reply.code(404);
  //     return { message: 'Game not found' };
  //   }

  //   // Get the game's pubkey
  //   const gamePubkey = game.pubkey;

  //   // Get move history for this game
  //   const moveHistory = await db.query.moveHistories.findFirst({
  //     where: eq(moveHistories.gameAccount, gamePubkey),
  //   });

  //   if (!moveHistory || !moveHistory.moves) {
  //     return {
  //       moves: [],
  //       totalMoves: 0
  //     };
  //   }

  //   // Parse moves from JSONB and transform to response format
  //   const movesArray = Array.isArray(moveHistory.moves) ? moveHistory.moves : [];
  //   const moves = movesArray.map((move: any, index: number) => ({
  //     moveNumber: index + 1,
  //     player: move.player || 'unknown',
  //     move: move,
  //     timestamp: move.timestamp ? new Date(move.timestamp).toISOString() : undefined,
  //   }));

  //   return {
  //     moves,
  //     totalMoves: moves.length
  //   };
  // });
}
