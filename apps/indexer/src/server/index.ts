import env from '@/config/env';
import AutoLoad from '@fastify/autoload';
import Cors from '@fastify/cors';
import Helmet from '@fastify/helmet';
import { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import UnderPressure from '@fastify/under-pressure';
import { FastifyInstance } from 'fastify';
import path from 'node:path';

export default async function createServer(fastify: FastifyInstance) {
  let server = fastify.withTypeProvider<TypeBoxTypeProvider>();

  // Set sensible default security headers
  await server.register(Helmet, {
    global: true,
    contentSecurityPolicy: !env.isDevelopment,
    crossOriginEmbedderPolicy: !env.isDevelopment,
  });

  // Enables the use of CORS in a Fastify application.
  await server.register(Cors, {
    origin: env.isDevelopment ? true : false,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key'],
  });

  // Auto-load plugins
  await server.register(AutoLoad, {
    dir: path.join(__dirname, 'plugins'),
    dirNameRoutePrefix: false,
  });

  // Auto-load routes from the routes directory
  await server.register(AutoLoad, {
    dir: path.join(__dirname, 'routes'),
    dirNameRoutePrefix: false,
    options: {
      prefix: '/api',
    },
  });

  // Add server health monitoring
  await server.register(UnderPressure, {
    maxEventLoopDelay: 1000,
    maxHeapUsedBytes: 1000000000,
    maxRssBytes: 1000000000,
    message: 'Under pressure!',
    retryAfter: 50,
  });

  // return fastify.withTypeProvider<TypeBoxTypeProvider>();
  return server;
}
