// import { db } from '@/db/client';
// import { players, games } from '@/db/schema';
// import { Type } from '@sinclair/typebox';
// import { FastifyInstance } from 'fastify';
// import { eq, desc, asc, and, or, sql } from 'drizzle-orm';

// // Player statistics response schema
// const playerStatsResponseSchema = Type.Object({
//   pubkey: Type.String(),
//   stats: Type.Object({
//     totalGames: Type.Number(),
//     wins: Type.Number(),
//     losses: Type.Number(),
//     draws: Type.Number(),
//     winRate: Type.Number(),
//     totalEarnings: Type.String(),
//     eloRating: Type.Number(),
//   }),
//   recentGames: Type.Array(Type.Object({
//     gameId: Type.String(),
//     result: Type.String(),
//     opponent: Type.String(),
//     timestamp: Type.String(),
//   })),
// });

// // Leaderboard query schema
// const leaderboardQuerySchema = Type.Object({
//   metric: Type.Optional(Type.String({
//     enum: ['wins', 'earnings', 'elo'],
//     default: 'elo',
//     description: 'Leaderboard metric',
//   })),
//   period: Type.Optional(Type.String({
//     enum: ['all', 'month', 'week'],
//     default: 'all',
//     description: 'Time period for leaderboard',
//   })),
//   limit: Type.Optional(Type.Number({
//     minimum: 1,
//     maximum: 100,
//     default: 20,
//     description: 'Number of players to return',
//   })),
// });

// // Leaderboard response schema
// const leaderboardResponseSchema = Type.Object({
//   leaderboard: Type.Array(Type.Object({
//     rank: Type.Number(),
//     pubkey: Type.String(),
//     value: Type.Number(),
//     totalGames: Type.Number(),
//   })),
// });

// export default async function (fastify: FastifyInstance) {
//   // GET /api/players/:pubkey - Get player statistics
//   fastify.get('/api/players/:pubkey', {
//     schema: {
//       params: Type.Object({
//         pubkey: Type.String({
//           description: 'Player public key',
//           pattern: '^[1-9A-HJ-NP-Za-km-z]{32,44}$', // Solana pubkey format
//         }),
//       }),
//       response: {
//         200: playerStatsResponseSchema,
//         404: Type.Object({
//           message: Type.String(),
//         }),
//       },
//     },
//   }, async (request, reply) => {
//     const { pubkey } = request.params;
    
//     // Get player stats
//     const player = await db.query.players.findFirst({
//       where: eq(players.pubkey, pubkey),
//     });
    
//     if (!player) {
//       reply.code(404);
//       return { message: 'Player not found' };
//     }
    
//     // Get recent games
//     const recentGames = await db.select({
//       gameId: games.gameId,
//       result: sql`CASE 
//         WHEN ${games.winner} = ${pubkey} THEN 'win' 
//         WHEN ${games.winner} IS NULL AND ${games.gameStatus} = 'completed' THEN 'draw' 
//         WHEN ${games.winner} IS NOT NULL AND ${games.winner} != ${pubkey} THEN 'loss' 
//         ELSE ${games.gameStatus} 
//       END`,
//       opponent: sql`CASE 
//         WHEN ${games.playerWhite} = ${pubkey} THEN ${games.playerBlack} 
//         ELSE ${games.playerWhite} 
//       END`,
//       timestamp: games.createdAt,
//     })
//       .from(games)
//       .where(
//         and(
//           or(
//             eq(games.playerWhite, pubkey),
//             eq(games.playerBlack, pubkey)
//           ),
//           eq(games.gameStatus, 'completed')
//         )
//       )
//       .orderBy(desc(games.createdAt))
//       .limit(10);
    
//     // Transform recent games
//     const formattedRecentGames = recentGames.map(game => ({
//       gameId: game.gameId.toString(),
//       result: game.result,
//       opponent: game.opponent || 'Unknown',
//       timestamp: new Date(Number(game.timestamp)).toISOString(),
//     }));
    
//     // Calculate win rate
//     const winRate = player.totalGames > 0 
//       ? player.wins / player.totalGames 
//       : 0;
    
//     return {
//       pubkey: player.pubkey,
//       stats: {
//         totalGames: player.totalGames,
//         wins: player.wins,
//         losses: player.losses,
//         draws: player.draws,
//         winRate: Number(winRate.toFixed(2)),
//         totalEarnings: player.totalWinnings.toString(),
//         eloRating: player.currentRating,
//       },
//       recentGames: formattedRecentGames,
//     };
//   });
  
//   // GET /api/leaderboard - Get player leaderboard
//   fastify.get('/api/leaderboard', {
//     schema: {
//       querystring: leaderboardQuerySchema,
//       response: {
//         200: leaderboardResponseSchema,
//       },
//     },
//   }, async (request, reply) => {
//     const { metric = 'elo', period = 'all', limit = 20 } = request.query;
    
//     // Determine which field to sort by based on metric
//     let sortField;
//     switch (metric) {
//       case 'wins':
//         sortField = players.wins;
//         break;
//       case 'earnings':
//         sortField = players.totalWinnings;
//         break;
//       case 'elo':
//       default:
//         sortField = players.currentRating;
//         break;
//     }
    
//     // Add time period filter if needed
//     let timeFilter = undefined;
//     const now = new Date();
    
//     if (period === 'month') {
//       const monthAgo = new Date();
//       monthAgo.setMonth(monthAgo.getMonth() - 1);
//       timeFilter = gte(players.lastGameAt, monthAgo);
//     } else if (period === 'week') {
//       const weekAgo = new Date();
//       weekAgo.setDate(weekAgo.getDate() - 7);
//       timeFilter = gte(players.lastGameAt, weekAgo);
//     }
    
//     // Query players
//     const leaderboardData = timeFilter
//       ? await db.select({
//           pubkey: players.pubkey,
//           value: sortField,
//           totalGames: players.totalGames,
//         })
//         .from(players)
//         .where(timeFilter)
//         .orderBy(desc(sortField))
//         .limit(limit)
//       : await db.select({
//           pubkey: players.pubkey,
//           value: sortField,
//           totalGames: players.totalGames,
//         })
//         .from(players)
//         .orderBy(desc(sortField))
//         .limit(limit);
    
//     // Transform to response format with ranks
//     const leaderboard = leaderboardData.map((player, index) => ({
//       rank: index + 1,
//       pubkey: player.pubkey,
//       value: metric === 'earnings' ? Number(player.value) : Number(player.value),
//       totalGames: player.totalGames,
//     }));
    
//     return { leaderboard };
//   });
// }