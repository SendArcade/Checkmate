import { db } from '@/db/client';
import { platformConfigs } from '@/db/schema';
import { paginatedQueryRequestDtoSchema } from '@/shared/api/paginated-query.request.dto';
import { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import { Type } from '@sinclair/typebox';
import { eq, and, desc, asc, sql, like, gte, lte, SQL } from 'drizzle-orm';
import {
  FastifyInstance,
  FastifyBaseLogger,
  RawReplyDefaultExpression,
  RawRequestDefaultExpression,
  RawServerDefault,
} from 'fastify';

const platformConfigFilterSchema = Type.Object({
  ...paginatedQueryRequestDtoSchema.properties,
  authority: Type.Optional(
    Type.String({
      description: 'Filter by authority pubkey',
      pattern: '^[1-9A-HJ-NP-Za-km-z]{32,44}$',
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
      enum: ['created_at', 'updated_at', 'fee_basis_points'],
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

const platformConfigResponseSchema = Type.Object({
  pubkey: Type.String(),
  feeBasisPoints: Type.Number(),
  authority: Type.String(),
  feeVault: Type.String(),
  bump: Type.Number(),
  createdAt: Type.String(),
  updatedAt: Type.String(),
  slot: Type.String(),
  signature: Type.Optional(Type.String()),
});

const platformConfigsListResponseSchema = Type.Object({
  platformConfigs: Type.Array(platformConfigResponseSchema),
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
  // GET /api/platform-configs - List platform configs with filtering and pagination
  fastify.get(
    '/api/platform-configs',
    {
      schema: {
        querystring: platformConfigFilterSchema,
        response: {
          200: platformConfigsListResponseSchema,
        },
      },
    },
    async (request) => {
      const {
        limit = 20,
        page = 0,
        authority,
        minFeeBasisPoints,
        maxFeeBasisPoints,
        from,
        to,
        sort = 'created_at',
        order = 'desc',
      } = request.query;
      const offset = page * limit;

      const conditions: SQL[] = [];

      if (authority) {
        conditions.push(eq(platformConfigs.authority, authority));
      }

      if (minFeeBasisPoints !== undefined) {
        conditions.push(
          gte(platformConfigs.feeBasisPoints, minFeeBasisPoints) as SQL,
        );
      }

      if (maxFeeBasisPoints !== undefined) {
        conditions.push(
          lte(platformConfigs.feeBasisPoints, maxFeeBasisPoints) as SQL,
        );
      }

      if (from) {
        conditions.push(gte(platformConfigs.createdAt, new Date(from)) as SQL);
      }

      if (to) {
        conditions.push(lte(platformConfigs.createdAt, new Date(to)) as SQL);
      }

      let sortField;
      switch (sort) {
        case 'updated_at':
          sortField = platformConfigs.updatedAt;
          break;
        case 'fee_basis_points':
          sortField = platformConfigs.feeBasisPoints;
          break;
        case 'created_at':
        default:
          sortField = platformConfigs.createdAt;
          break;
      }

      const sortOrder = order === 'asc' ? asc(sortField) : desc(sortField);

      const countQuery =
        conditions.length > 0
          ? await db
              .select({ count: sql`count(*)` })
              .from(platformConfigs)
              .where(and(...conditions))
          : await db.select({ count: sql`count(*)` }).from(platformConfigs);

      const total = Number(countQuery[0]?.count || 0);

      const configsQuery =
        conditions.length > 0
          ? await db
              .select()
              .from(platformConfigs)
              .where(and(...conditions))
              .orderBy(sortOrder)
              .limit(limit)
              .offset(offset)
          : await db
              .select()
              .from(platformConfigs)
              .orderBy(sortOrder)
              .limit(limit)
              .offset(offset);

      const configsList = configsQuery.map((config) => ({
        pubkey: config.pubkey,
        feeBasisPoints: config.feeBasisPoints,
        authority: config.authority,
        feeVault: config.feeVault,
        bump: config.bump,
        createdAt: config.createdAt?.toISOString() || '',
        updatedAt: config.updatedAt?.toISOString() || '',
        slot: config.slot.toString(),
        signature: config.signature || undefined,
      }));

      return {
        platformConfigs: configsList,
        total,
        limit,
        offset,
      };
    },
  );

  // GET /api/platform-configs/:pubkey - Get a specific platform config
  fastify.get(
    '/api/platform-configs/:pubkey',
    {
      schema: {
        params: Type.Object({
          pubkey: Type.String({
            description: 'Platform config pubkey',
            pattern: '^[1-9A-HJ-NP-Za-km-z]{32,44}$',
          }),
        }),
        response: {
          200: platformConfigResponseSchema,
          404: Type.Object({
            message: Type.String(),
          }),
        },
      },
    },
    async (request, reply) => {
      const { pubkey } = request.params;

      const config = await db.query.platformConfigs.findFirst({
        where: eq(platformConfigs.pubkey, pubkey),
      });

      if (!config) {
        reply.code(404);
        return { message: 'Platform config not found' };
      }

      return {
        pubkey: config.pubkey,
        feeBasisPoints: config.feeBasisPoints,
        authority: config.authority,
        feeVault: config.feeVault,
        bump: config.bump,
        createdAt: config.createdAt?.toISOString() || '',
        updatedAt: config.updatedAt?.toISOString() || '',
        slot: config.slot.toString(),
        signature: config.signature || undefined,
      };
    },
  );
}
