import { AccountListener } from './listener';
import { QueueManager } from '../queue/manager';
import { QueueProcessor } from './queueProcessor';
import { logger } from '../utils/logger';
import env from '../config/env';
import { HealthCheck } from '../utils/healthCheck';
import { HistoricalSync } from './sync';
import { AccountProcessor } from './processor';
import { createSolanaRpc, SolanaRpcApi } from '@solana/kit';

export class Indexer {
  private listener: AccountListener;
  private queueManager: QueueManager;
  private queueProcessor: QueueProcessor;
  private historicalSync: HistoricalSync;
  // private accountProcessor: AccountProcessor;
  private isRunning: boolean = false;
  private healthCheck: HealthCheck;

  constructor() {
    // Initialize components
    const rpc = createSolanaRpc(env.solana.rpcUrl);
    this.queueManager = new QueueManager();
    // this.accountProcessor = new AccountProcessor();
    this.historicalSync = new HistoricalSync(
      rpc as unknown as SolanaRpcApi,
      env.solana.programId,
      this.queueManager
    );
    
    this.listener = new AccountListener(env.solana.programId, this.queueManager);
    this.queueProcessor = new QueueProcessor(this.queueManager, {
      maxWorkers: 4,
      batchSize: env.solana.batchSize || 10,
      programId: env.solana.programId,
    });
    this.healthCheck = HealthCheck.getInstance();
  }

  public async start(): Promise<void> {
    if (this.isRunning) {
      logger.warn('Indexer is already running');
      return;
    }
    
    logger.info('Starting indexer');
    
    try {
      // First, run historical sync to catch up with all existing accounts
      logger.info('Starting historical sync of all program accounts');
      await this.historicalSync.syncAllAccounts();
      logger.info('Historical sync completed successfully');
      
      // Initialize and start the queue processor
      await this.queueProcessor.initialize();
      
      // Initialize and start the account listener for real-time updates
      await this.listener.initialize();
      
      this.isRunning = true;
      
      // Register with health check
      this.healthCheck.registerMetrics('indexer', {
        isRunning: this.isRunning,
      });
      
      // Set health status to healthy
      this.healthCheck.updateStatus('healthy');
      
      logger.info('Indexer started successfully');
    } catch (error) {
      logger.error('Failed to start indexer', { error });
      this.healthCheck.updateStatus('unhealthy');
      throw error;
    }
  }

  public async getHealth() {
    return this.healthCheck.checkHealth();
  }

  public async getStatus(): Promise<{
    isRunning: boolean;
    queueMetrics: any;
    processorMetrics: any;
    health: any;
  }> {
    const queueMetrics = await this.listener.getQueueMetrics();
    const processorMetrics = await this.queueProcessor.getProcessorMetrics();
    const health = await this.healthCheck.checkHealth();

    return {
      isRunning: this.isRunning,
      queueMetrics,
      processorMetrics,
      health,
    };
  }
}