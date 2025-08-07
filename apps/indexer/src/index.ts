import { env } from './config';
// Import the Indexer class
import { Indexer } from './indexer';
// Import the server setup
import server from './server';
import { logger } from './utils/logger';
import GracefulServer from '@gquittet/graceful-server';
import Fastify from 'fastify';
import { randomUUID } from 'node:crypto';

// import { closeDbConnection } from './shared/db/postgres';

async function startIndexer() {
  try {
    logger.info('Starting indexer...');

    // Create and start the Indexer instance
    const indexer = new Indexer();
    await indexer.start();

    logger.info('Indexer started successfully');
    return indexer;
  } catch (error) {
    logger.error('Error starting indexer', { error });
    throw error;
  }
}

async function init() {
  const fastify = Fastify({
    logger: {
      level: env.log.level,
      redact: ['headers.authorization'],
    },
    genReqId: function (req) {
      return (req.headers['request-id'] as string) ?? randomUUID();
    },
    ignoreDuplicateSlashes: true,
    ajv: {
      customOptions: {
        keywords: ['example'],
      },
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
    // Start the indexer
    await startIndexer();

    // Start the API server
    await fastify.listen({ port: env.server.port, host: '0.0.0.0' });
    gracefulServer.setReady();
  } catch (error) {
    fastify.log.error(error);
    process.exit(1);
  }
}

init();
