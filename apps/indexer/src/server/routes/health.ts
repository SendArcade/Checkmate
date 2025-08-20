import { HealthCheck } from '../../utils/healthCheck';
import { logger } from '@/utils/logger';
import { FastifyInstance } from 'fastify';

export default async function (fastify: FastifyInstance) {
  const healthCheck = HealthCheck.getInstance();

  fastify.get('/health', async (_request, reply) => {
    const health = await healthCheck.checkHealth();
    // Set appropriate status code based on health status
    if (health.status === 'healthy') {
      reply.code(200);
    } else if (health.status === 'degraded') {
      reply.code(200); // Still 200 but with degraded status in body
    } else {
      reply.code(503); // Service Unavailable
    }

    return health;
  });

  fastify.get('/metrics', async (_request, _reply) => {
    const health = await healthCheck.checkHealth();
    return health.components;
  });
}
