import { Connection, ConnectionConfig, PublicKey, Commitment } from '@solana/web3.js';
import env from './env';

// Connection configuration
const connectionConfig: ConnectionConfig = {
  commitment: env.solana.commitment as Commitment,
  confirmTransactionInitialTimeout: 60000, // 60 seconds
  disableRetryOnRateLimit: false,
};

// Create primary connection
const primaryConnection = new Connection(env.solana.rpcUrl, connectionConfig);

// Create backup connections if available
const backupConnections = env.solana.backupRpcUrls.map(
  (url) => new Connection(url, connectionConfig)
);

// Program ID
const programId = new PublicKey(env.solana.programId);

// RPC endpoint failover mechanism
let currentConnectionIndex = 0;

/**
 * Get the current active connection
 * @returns The current Solana connection
 */
const getConnection = (): Connection => {
  const connections = [primaryConnection, ...backupConnections];
  return connections[currentConnectionIndex];
};

/**
 * Switch to the next available RPC endpoint
 * @returns The new active connection
 */
const switchToNextRpcEndpoint = (): Connection => {
  const connections = [primaryConnection, ...backupConnections];
  currentConnectionIndex = (currentConnectionIndex + 1) % connections.length;
  return connections[currentConnectionIndex];
};

/**
 * Reset to the primary RPC endpoint
 */
const resetToDefaultRpcEndpoint = (): void => {
  currentConnectionIndex = 0;
};

export default {
  primaryConnection,
  backupConnections,
  programId,
  getConnection,
  switchToNextRpcEndpoint,
  resetToDefaultRpcEndpoint,
  config: {
    commitment: env.solana.commitment,
    wsEndpoint: env.solana.wsUrl,
    rateLimit: env.solana.rateLimit,
  },
};