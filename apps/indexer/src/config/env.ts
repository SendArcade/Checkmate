import { Static, Type } from '@sinclair/typebox';
import envSchema from 'env-schema';

enum NodeEnv {
  development = 'development',
  production = 'production',
  test = 'test',
}

export enum LogLevel {
  debug = 'debug',
  info = 'info',
  warn = 'warn',
  error = 'error',
}

const schema = Type.Object({
  // Database configuration
  DATABASE_URL: Type.String(),

  // Server configuration
  LOG_LEVEL: Type.Enum(LogLevel),
  NODE_ENV: Type.Enum(NodeEnv),
  HOST: Type.String({ default: 'localhost' }),
  PORT: Type.Number({ default: 3000 }),

  // Solana configuration
  SOLANA_RPC_URL: Type.String(),
  SOLANA_ER_RPC_URL: Type.String(),
  SOLANA_WS_URL: Type.Optional(Type.String()),
  SOLANA_ER_WS_URL: Type.Optional(Type.String()),
  SOLANA_COMMITMENT: Type.Optional(Type.String({ default: 'confirmed' })),
  SOLANA_PROGRAM_ID: Type.String(),
  SOLANA_BACKUP_RPC_URLS: Type.Optional(Type.String()),
  SOLANA_RATE_LIMIT: Type.Optional(Type.Number({ default: 100 })),
});

const env = envSchema<Static<typeof schema>>({
  dotenv: true,
  schema,
});

export default {
  nodeEnv: env.NODE_ENV,
  isDevelopment: env.NODE_ENV === NodeEnv.development,
  isProduction: env.NODE_ENV === NodeEnv.production,
  isTest: env.NODE_ENV === NodeEnv.test,
  version: process.env.npm_package_version ?? '0.0.0',
  log: {
    level: env.LOG_LEVEL,
  },
  server: {
    host: env.HOST,
    port: env.PORT,
  },
  db: {
    url: env.DATABASE_URL,
  },
  solana: {
    rpcUrl: env.SOLANA_RPC_URL,
    wsUrl:
      env.SOLANA_WS_URL || env.SOLANA_RPC_URL.replace('https://', 'wss://'),
    erRpcUrl: env.SOLANA_ER_RPC_URL,
    erWsUrl:
      env.SOLANA_ER_WS_URL ||
      env.SOLANA_ER_RPC_URL.replace('https://', 'wss://'),
    commitment: env.SOLANA_COMMITMENT || 'confirmed',
    programId: env.SOLANA_PROGRAM_ID,
    backupRpcUrls: env.SOLANA_BACKUP_RPC_URLS
      ? env.SOLANA_BACKUP_RPC_URLS.split(',')
      : [],
    rateLimit: env.SOLANA_RATE_LIMIT || 100,
    batchSize: 100,
  },
};
