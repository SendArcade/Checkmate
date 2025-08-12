import rateLimit from '@fastify/rate-limit';
import { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

async function rateLimitPlugin(fastify: FastifyInstance) {
  await fastify.register(rateLimit, {
    max: 100, // Maximum 100 requests per timeWindow
    timeWindow: '1 minute', // Per minute

    // Redis could be used for distributed rate limiting in production
    // redis: new Redis({ host: '127.0.0.1' })

    // Customize error response
    errorResponseBuilder: (_request, context) => ({
      statusCode: 429,
      error: 'Too Many Requests',
      message: `Rate limit exceeded, retry in ${context.after}`,
    }),

    // Different limits for different routes
    keyGenerator: (request) => {
      // Use IP address as default key
      const key = request.ip;

      // Apply stricter limits to leaderboard and player stats endpoints
      if (
        request.url.includes('/api/leaderboard') ||
        request.url.includes('/api/players')
      ) {
        return `${key}-stats`;
      }

      return key;
    },
  });

  fastify.log.info('Rate limiting enabled');
}

export default fp(rateLimitPlugin, {
  name: 'rateLimit',
  // dependencies: ['helmet'],
});
