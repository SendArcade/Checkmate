import { db } from '@/db/client';
import { integratorConfigs } from '@/db/schema';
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

const integratorConfigFilterSchema = Type.Object({
  ...paginatedQueryRequestDtoSchema.properties,
  integratorId: Type.Optional(
    Type.String({
      description: 'Filter by integrator ID',
      pattern: '^[1-9A-HJ-NP-Za-km-z]{32,44}$', // Solana pubkey format
    }),
  ),
  integrator: Type.Optional(
    Type.String({
      description: 'Filter by integrator pubkey',
      pattern: '^[1-9A-HJ-NP-Za-km-z]{32,44}$', // Solana pubkey format
    }),
  ),
  minFeeBasisPoints: Type.Optional(
    Type.Number({
      description: 'Filter by minimum fee basis points',
      minimum: 0,
    }),
  ),
  maxFeeBasisPoints: Type.Optional(
    Type.Number({
      description: 'Filter by maximum fee basis points',
      minimum: 0,
    }),
  ),
  minTotalGames: Type.Optional(
    Type.Number({
      description: 'Filter by minimum total games created',
      minimum: 0,
    }),
  ),
  minTotalVolume: Type.Optional(
    Type.Number({
      description: 'Filter by minimum total volume',
      minimum: 0,
    }),
  ),
  from: Type.Optional(
    Type.String({
      description: 'Filter configs created after this date (ISO format)',
      format: 'date-time',
    }),
  ),
  to: Type.Optional(
    Type.String({
      description: 'Filter configs created before this date (ISO format)',
      format: 'date-time',
    }),
  ),
  sort: Type.Optional(
    Type.String({
      enum: [
        'created_at',
        'updated_at',
        'total_games_created',
        'total_volume',
        'platform_fees_collected',
        'fee_basis_points',
      ],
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

const integratorConfigResponseSchema = Type.Object({
  pubkey: Type.String(),
  integratorId: Type.String(),
  integrator: Type.String(),
  feeBasisPoints: Type.Number(),
  feeVault: Type.String(),
  totalGamesCreated: Type.String(),
  activeGamesCount: Type.Number(),
  totalVolume: Type.String(),
  platformFeesCollected: Type.String(),
  nextGameId: Type.String(),
  bump: Type.Number(),
  createdAt: Type.String(),
  updatedAt: Type.String(),
  slot: Type.String(),
  signature: Type.Optional(Type.String()),
});

const integratorConfigsListResponseSchema = Type.Object({
  integratorConfigs: Type.Array(integratorConfigResponseSchema),
  total: Type.Number(),
  limit: Type.Number(),
  offset: Type.Number(),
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
  // GET /api/integrator-configs - List integrator configs with filtering and pagination
  fastify.get(
    '/api/integrator-configs',
    {
      schema: {
        querystring: integratorConfigFilterSchema,
        response: {
          200: integratorConfigsListResponseSchema,
        },
      },
    },
    async (request) => {
      const {
        limit = 20,
        page = 0,
        integratorId,
        integrator,
        minFeeBasisPoints,
        maxFeeBasisPoints,
        minTotalGames,
        minTotalVolume,
        from,
        to,
        sort = 'created_at',
        order = 'desc',
      } = request.query;
      const offset = page * limit;

      const conditions: SQL[] = [];

      if (integratorId) {
        conditions.push(eq(integratorConfigs.integratorId, integratorId));
      }

      if (integrator) {
        conditions.push(eq(integratorConfigs.integrator, integrator));
      }

      if (minFeeBasisPoints !== undefined) {
        conditions.push(
          gte(integratorConfigs.feeBasisPoints, minFeeBasisPoints) as SQL,
        );
      }

      if (maxFeeBasisPoints !== undefined) {
        conditions.push(
          lte(integratorConfigs.feeBasisPoints, maxFeeBasisPoints) as SQL,
        );
      }

      if (minTotalGames !== undefined) {
        conditions.push(
          gte(integratorConfigs.totalGamesCreated, minTotalGames) as SQL,
        );
      }

      if (minTotalVolume !== undefined) {
        conditions.push(
          gte(integratorConfigs.totalVolume, minTotalVolume) as SQL,
        );
      }

      if (from) {
        conditions.push(
          gte(integratorConfigs.createdAt, new Date(from)) as SQL,
        );
      }

      if (to) {
        conditions.push(lte(integratorConfigs.createdAt, new Date(to)) as SQL);
      }

      let sortField;
      switch (sort) {
        case 'updated_at':
          sortField = integratorConfigs.updatedAt;
          break;
        case 'total_games_created':
          sortField = integratorConfigs.totalGamesCreated;
          break;
        case 'total_volume':
          sortField = integratorConfigs.totalVolume;
          break;
        case 'platform_fees_collected':
          sortField = integratorConfigs.platformFeesCollected;
          break;
        case 'fee_basis_points':
          sortField = integratorConfigs.feeBasisPoints;
          break;
        case 'created_at':
        default:
          sortField = integratorConfigs.createdAt;
          break;
      }

      const sortOrder = order === 'asc' ? asc(sortField) : desc(sortField);

      const countQuery =
        conditions.length > 0
          ? await db
              .select({ count: sql`count(*)` })
              .from(integratorConfigs)
              .where(and(...conditions))
          : await db.select({ count: sql`count(*)` }).from(integratorConfigs);

      const total = Number(countQuery[0]?.count || 0);

      const configsQuery =
        conditions.length > 0
          ? await db
              .select()
              .from(integratorConfigs)
              .where(and(...conditions))
              .orderBy(sortOrder)
              .limit(limit)
              .offset(offset)
          : await db
              .select()
              .from(integratorConfigs)
              .orderBy(sortOrder)
              .limit(limit)
              .offset(offset);

      const configsList = configsQuery.map((config) => ({
        pubkey: config.pubkey,
        integratorId: config.integratorId,
        integrator: config.integrator,
        feeBasisPoints: config.feeBasisPoints,
        feeVault: config.feeVault,
        totalGamesCreated: config.totalGamesCreated?.toString() || '0',
        activeGamesCount: config.activeGamesCount || 0,
        totalVolume: config.totalVolume?.toString() || '0',
        platformFeesCollected: config.platformFeesCollected?.toString() || '0',
        nextGameId: config.nextGameId?.toString() || '0',
        bump: config.bump,
        createdAt: config.createdAt?.toISOString() || '',
        updatedAt: config.updatedAt?.toISOString() || '',
        slot: config.slot.toString(),
        signature: config.signature || undefined,
      }));

      return {
        integratorConfigs: configsList,
        total,
        limit,
        offset,
      };
    },
  );

  // GET /api/integrator-configs/:pubkey - Get a specific integrator config
  fastify.get(
    '/api/integrator-configs/:pubkey',
    {
      schema: {
        params: Type.Object({
          pubkey: Type.String({
            description: 'Integrator config pubkey',
            pattern: '^[1-9A-HJ-NP-Za-km-z]{32,44}$',
          }),
        }),
        response: {
          200: integratorConfigResponseSchema,
          404: Type.Object({
            message: Type.String(),
          }),
        },
      },
    },
    async (request, reply) => {
      const { pubkey } = request.params;

      const config = await db.query.integratorConfigs.findFirst({
        where: eq(integratorConfigs.pubkey, pubkey),
      });

      if (!config) {
        reply.code(404);
        return { message: 'Integrator config not found' };
      }

      return {
        pubkey: config.pubkey,
        integratorId: config.integratorId,
        integrator: config.integrator,
        feeBasisPoints: config.feeBasisPoints,
        feeVault: config.feeVault,
        totalGamesCreated: config.totalGamesCreated?.toString() || '0',
        activeGamesCount: config.activeGamesCount || 0,
        totalVolume: config.totalVolume?.toString() || '0',
        platformFeesCollected: config.platformFeesCollected?.toString() || '0',
        nextGameId: config.nextGameId?.toString() || '0',
        bump: config.bump,
        createdAt: config.createdAt?.toISOString() || '',
        updatedAt: config.updatedAt?.toISOString() || '',
        slot: config.slot.toString(),
        signature: config.signature || undefined,
      };
    },
  );
}
