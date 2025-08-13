import { db } from '@/db/client';
import { players, games } from '@/db/schema';
import { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import { Type } from '@sinclair/typebox';
import { eq, desc, and, or, sql, gte, SQL } from 'drizzle-orm';
import {
  FastifyInstance,
  FastifyBaseLogger,
  RawReplyDefaultExpression,
  RawRequestDefaultExpression,
  RawServerDefault,
} from 'fastify';

const playerStatsResponseSchema = Type.Object({
  pubkey: Type.String(),
  stats: Type.Object({
    totalGames: Type.Number(),
    gamesAsWhite: Type.Number(),
    gamesAsBlack: Type.Number(),
    wins: Type.Number(),
    losses: Type.Number(),
    draws: Type.Number(),
    gamesCancelled: Type.Number(),
    gamesTimedOut: Type.Number(),
    winRate: Type.Number(),
    totalEarnings: Type.String(),
    netEarnings: Type.String(),
    totalEntryFees: Type.String(),
    eloRating: Type.Number(),
    peakRating: Type.Number(),
    averageGameDuration: Type.Union([Type.Number(), Type.Null()]),
    totalMovesPlayed: Type.Number(),
  }),
  activity: Type.Object({
    firstGameAt: Type.Union([Type.String(), Type.Null()]),
    lastGameAt: Type.Union([Type.String(), Type.Null()]),
    lastActiveAt: Type.Union([Type.String(), Type.Null()]),
  }),
  recentGames: Type.Array(
    Type.Object({
      gameId: Type.String(),
      gamePubkey: Type.String(),
      result: Type.String(),
      opponent: Type.Union([Type.String(), Type.Null()]),
      playerColor: Type.String(),
      gameStatus: Type.String(),
      entryFee: Type.String(),
      winnings: Type.String(),
      moveCount: Type.Number(),
      createdAt: Type.String(),
      finishedAt: Type.Union([Type.String(), Type.Null()]),
    }),
  ),
});

// Leaderboard query schema
const leaderboardQuerySchema = Type.Object({
  metric: Type.Optional(
    Type.String({
      enum: ['wins', 'earnings', 'elo', 'totalGames'],
      default: 'elo',
      description: 'Leaderboard metric',
    }),
  ),
  period: Type.Optional(
    Type.String({
      enum: ['all', 'month', 'week'],
      default: 'all',
      description: 'Time period for leaderboard',
    }),
  ),
  limit: Type.Optional(
    Type.Number({
      minimum: 1,
      maximum: 100,
      default: 20,
      description: 'Number of players to return',
    }),
  ),
});

// Leaderboard response schema
const leaderboardResponseSchema = Type.Object({
  leaderboard: Type.Array(
    Type.Object({
      rank: Type.Number(),
      pubkey: Type.String(),
      value: Type.Number(),
      totalGames: Type.Number(),
      winRate: Type.Number(),
    }),
  ),
  total: Type.Number(),
  metric: Type.String(),
  period: Type.String(),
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
  // GET /api/players/:pubkey - Get player statistics
  fastify.get(
    '/api/players/:pubkey',
    {
      schema: {
        params: Type.Object({
          pubkey: Type.String({
            description: 'Player public key',
            pattern: '^[1-9A-HJ-NP-Za-km-z]{32,44}$', // Solana pubkey format
          }),
        }),
        response: {
          200: playerStatsResponseSchema,
          404: Type.Object({
            message: Type.String(),
          }),
        },
      },
    },
    async (request, reply) => {
      const { pubkey } = request.params;

      // Get player stats
      const player = await db.query.players.findFirst({
        where: eq(players.pubkey, pubkey),
      });

      if (!player) {
        reply.code(404);
        return { message: 'Player not found' };
      }

      // Get recent games using the player_game_history view logic
      const recentGames = await db
        .select({
          gamePubkey: games.pubkey,
          gameId: games.gameId,
          playerColor: sql<string>`CASE 
        WHEN ${games.playerWhite} = ${pubkey} THEN 'White'
        ELSE 'Black'
      END`,
          gameStatus: games.gameStatus,
          gameResult: games.gameResult,
          outcome: sql<string>`CASE 
        WHEN ${games.winner} = ${pubkey} THEN 'won'
        WHEN ${games.winner} IS NOT NULL AND ${games.winner} != ${pubkey} THEN 'lost'
        WHEN ${games.gameResult} IN ('Stalemate', 'DrawByAgreement', 'FiftyMoveRule', 'InsufficientMaterial', 'ThreefoldRepetition') THEN 'draw'
        ELSE 'ongoing'
      END`,
          opponent: sql<string>`CASE 
        WHEN ${games.playerWhite} = ${pubkey} THEN ${games.playerBlack}
        ELSE ${games.playerWhite}
      END`,
          entryFee: games.entryFee,
          winnings: sql<string>`CASE 
        WHEN ${games.winner} = ${pubkey} THEN ${games.totalPrizePool}
        ELSE 0
      END`,
          moveCount: games.moveCount,
          createdAt: games.createdAt,
          finishedAt: games.finishedAt,
        })
        .from(games)
        .where(or(eq(games.playerWhite, pubkey), eq(games.playerBlack, pubkey)))
        .orderBy(desc(games.createdAt))
        .limit(10);

      // Transform recent games
      const formattedRecentGames = recentGames.map((game) => ({
        gameId: game.gameId.toString(),
        gamePubkey: game.gamePubkey,
        result: game.outcome,
        opponent: game.opponent,
        playerColor: game.playerColor,
        gameStatus: game.gameStatus,
        entryFee: game.entryFee.toString(),
        winnings: game.winnings.toString(),
        moveCount: game.moveCount || 0,
        createdAt: game.createdAt?.toISOString() || '',
        finishedAt: game.finishedAt?.toISOString() || null,
      }));

      // Calculate win rate
      const winRate =
        player.totalGames && player.totalGames > 0
          ? Number((player.wins! / player.totalGames).toFixed(4))
          : 0;

      return {
        pubkey: player.pubkey,
        stats: {
          totalGames: player.totalGames || 0,
          gamesAsWhite: player.gamesAsWhite || 0,
          gamesAsBlack: player.gamesAsBlack || 0,
          wins: player.wins || 0,
          losses: player.losses || 0,
          draws: player.draws || 0,
          gamesCancelled: player.gamesCancelled || 0,
          gamesTimedOut: player.gamesTimedOut || 0,
          winRate,
          totalEarnings: player.totalWinnings?.toString() || '0',
          netEarnings: player.netEarnings?.toString() || '0',
          totalEntryFees: player.totalEntryFees?.toString() || '0',
          eloRating: player.currentRating || 1200,
          peakRating: player.peakRating || 1200,
          averageGameDuration: player.averageGameDuration,
          totalMovesPlayed: player.totalMovesPlayed || 0,
        },
        activity: {
          firstGameAt: player.firstGameAt?.toISOString() || null,
          lastGameAt: player.lastGameAt?.toISOString() || null,
          lastActiveAt: player.lastActiveAt?.toISOString() || null,
        },
        recentGames: formattedRecentGames,
      };
    },
  );

  // GET /api/leaderboard - Get player leaderboard
  fastify.get(
    '/api/leaderboard',
    {
      schema: {
        querystring: leaderboardQuerySchema,
        response: {
          200: leaderboardResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { metric = 'elo', period = 'all', limit = 20 } = request.query;

      // Determine which field to sort by based on metric
      let sortField;
      switch (metric) {
        case 'wins':
          sortField = players.wins;
          break;
        case 'earnings':
          sortField = players.totalWinnings;
          break;
        case 'totalGames':
          sortField = players.totalGames;
          break;
        case 'elo':
        default:
          sortField = players.currentRating;
          break;
      }

      // Add time period filter if needed
      let timeFilter: SQL | undefined = undefined;

      if (period === 'month') {
        const monthAgo = new Date();
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        timeFilter = gte(players.lastGameAt, monthAgo);
      } else if (period === 'week') {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        timeFilter = gte(players.lastGameAt, weekAgo);
      }

      // Build where conditions
      const whereConditions = [
        // Only include players with at least one game
        sql`${players.totalGames} > 0`,
      ];

      if (timeFilter) {
        whereConditions.push(timeFilter);
      }

      // Query players
      const leaderboardData = await db
        .select({
          pubkey: players.pubkey,
          value: sortField,
          totalGames: players.totalGames,
          wins: players.wins,
        })
        .from(players)
        .where(and(...whereConditions))
        .orderBy(desc(sortField))
        .limit(limit);

      // Get total count for pagination info
      const totalCountResult = await db
        .select({
          count: sql<number>`count(*)`,
        })
        .from(players)
        .where(and(...whereConditions));

      const totalCount = totalCountResult[0]?.count || 0;

      // Transform to response format with ranks
      const leaderboard = leaderboardData.map((player, index) => {
        const winRate =
          player.totalGames && player.totalGames > 0
            ? Number(((player.wins || 0) / player.totalGames).toFixed(4))
            : 0;

        return {
          rank: index + 1,
          pubkey: player.pubkey,
          value: Number(player.value || 0),
          totalGames: player.totalGames || 0,
          winRate,
        };
      });

      return {
        leaderboard,
        total: totalCount,
        metric,
        period,
      };
    },
  );
}
