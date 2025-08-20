import { env } from './config';
import { Indexer } from './indexer';
import server from './server';
import { logger } from './utils/logger';
import GracefulServer from '@gquittet/graceful-server';
import Fastify from 'fastify';
import { randomUUID } from 'node:crypto';

// import { closeDbConnection } from './shared/db/postgres';

async function startIndexer() {
  try {
    const indexer = new Indexer();
    await indexer.start();
    return indexer;
  } catch (error) {
    logger.error('Error starting indexer', { error });
    throw error;
  }
}

async function init() {
  const fastify = Fastify({
    logger: {
      level: env.log?.level || (env.isProduction ? 'warn' : 'debug'),
      transport: env.isDevelopment
        ? {
            target: 'pino-pretty',
            options: {
              colorize: true,
              translateTime: 'SYS:standard',
              ignore: 'pid,hostname',
            },
          }
        : undefined,
      redact: ['headers.authorization'],
      serializers: {
        req: (req) => ({
          method: req.method,
          url: req.url,
          headers: req.headers,
          hostname: req.hostname,
          remoteAddress: req.ip,
          remotePort: req.socket?.remotePort,
        }),
        res: (res) => ({
          statusCode: res.statusCode,
          headers: res.getHeaders ? res.getHeaders() : res.headers,
        }),
      },
    },
    genReqId: function (req) {
      return (req.headers['request-id'] as string) ?? randomUUID();
    },
    ignoreDuplicateSlashes: true,
    ajv: {
      customOptions: {},
    },
  });

  await server(fastify);

  const gracefulServer = GracefulServer(fastify.server, {
    closePromises: [
      // closeDbConnection
    ],
  });

  gracefulServer.on(GracefulServer.READY, () => {
    fastify.log.info('Server is ready');
  });

  gracefulServer.on(GracefulServer.SHUTTING_DOWN, () => {
    fastify.log.info('Server is shutting down');
  });

  gracefulServer.on(GracefulServer.SHUTDOWN, (error) => {
    fastify.log.info('Server is down because of', error.message);
  });

  try {
    await startIndexer();

    await fastify.listen({ port: env.server.port, host: '0.0.0.0' });
    gracefulServer.setReady();
  } catch (error) {
    fastify.log.error(error);
    process.exit(1);
  }
}

init();
