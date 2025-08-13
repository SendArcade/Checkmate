import env from '../config/env';
import { db } from '../db/client';
import { processingQueue, syncStatus } from '../db/schema';
import { QueueItem, QueueManager } from '../queue/manager';
import { logger } from '../utils/logger';
import { AccountProcessor } from './processor';
import { eq, and, sql } from 'drizzle-orm';
import { join } from 'path';
import { Worker } from 'worker_threads';

// Interface for processed event tracking
interface ProcessedEvent {
  accountPubkey: string;
  slot: number;
  signature: string | null;
}

export class QueueProcessor {
  private queueManager: QueueManager;
  private accountProcessor: AccountProcessor;
  private workers: Worker[] = [];
  private isProcessing: boolean = false;
  private processingInterval: NodeJS.Timeout | null = null;
  private processedEvents: Map<string, ProcessedEvent> = new Map();
  private maxWorkers: number;
  private batchSize: number;
  private programId: string;

  constructor(
    queueManager: QueueManager,
    options?: {
      maxWorkers?: number;
      batchSize?: number;
      programId?: string;
    },
  ) {
    this.queueManager = queueManager;
    this.accountProcessor = new AccountProcessor();
    this.maxWorkers = options?.maxWorkers || 4; // Default to 4 workers
    this.batchSize = options?.batchSize || 10; // Default batch size
    this.programId = options?.programId || env.solana.programId;
  }

  /**
   * Initialize the queue processor and start processing
   */
  public async initialize(): Promise<void> {
    logger.info('Initializing queue processor');

    // Initialize the processed events cache from database
    await this.initializeProcessedEventsCache();

    // Start the processing loop
    this.startProcessing();

    logger.info('Queue processor initialized');
  }

  /**
   * Initialize the processed events cache from database
   * This helps with idempotent processing by tracking recently processed events
   */
  private async initializeProcessedEventsCache(): Promise<void> {
    try {
      // Get recently completed items from the processing queue
      const recentlyProcessed = await db.query.processingQueue.findMany({
        where: eq(processingQueue.status, 'completed'),
        orderBy: [processingQueue.processedAt],
        limit: 1000, // Limit to most recent 1000 items
      });

      // Add to the processed events cache
      for (const item of recentlyProcessed) {
        const key = this.getIdempotencyKey(
          item.accountPubkey,
          item.slot,
          item.signature,
        );
        this.processedEvents.set(key, {
          accountPubkey: item.accountPubkey,
          slot: Number(item.slot),
          signature: item.signature,
        });
      }

      logger.info('Initialized processed events cache', {
        cacheSize: this.processedEvents.size,
      });
    } catch (error) {
      logger.error('Error initializing processed events cache', { error });
    }
  }

  /**
   * Start processing the queue at regular intervals
   */
  private startProcessing(): void {
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
    }

    this.processingInterval = setInterval(() => {
      this.processNextBatch();
    }, 100); // Process every 100ms

    logger.info('Queue processor started');
  }

  /**
   * Stop processing the queue
   */
  public stopProcessing(): void {
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = null;
    }

    logger.info('Queue processor stopped');
  }

  /**
   * Process the next batch of items from the queue
   */
  private async processNextBatch(): Promise<void> {
    if (this.isProcessing) {
      return;
    }

    this.isProcessing = true;

    try {
      // Get next batch from queue manager
      const batch = await this.queueManager.getNextBatch(this.batchSize);

      if (batch.length === 0) {
        this.isProcessing = false;
        return;
      }

      logger.info('Processing batch from queue', { batchSize: batch.length });

      // Process each item in the batch
      const promises = batch.map((item) => this.processQueueItem(item));

      // Wait for all items to be processed
      await Promise.allSettled(promises);

      // Update sync status
      await this.updateSyncStatus(batch);
    } catch (error) {
      logger.error('Error processing batch', { error });
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Process a single item from the queue
   */
  private async processQueueItem(item: QueueItem): Promise<void> {
    try {
      const {
        accountPubkey,
        accountType,
        accountData,
        eventType,
        slot,
        signature,
      } = item;

      // Check for idempotency - skip if already processed
      const idempotencyKey = this.getIdempotencyKey(
        accountPubkey,
        slot,
        signature,
      );
      if (this.processedEvents.has(idempotencyKey)) {
        logger.info('Skipping already processed item', { accountPubkey, slot });
        await this.queueManager.markAsProcessed(accountPubkey);
        return;
      }

      // Validate account ownership
      if (!this.validateAccountOwnership(accountData)) {
        logger.warn('Invalid account ownership', {
          accountPubkey,
          owner: accountData.owner,
        });
        await this.queueManager.markAsFailed(
          accountPubkey,
          new Error('Invalid account ownership'),
        );
        return;
      }

      // Process the account using the account processor
      await this.accountProcessor.processAccount(
        accountPubkey,
        accountType,
        accountData,
        slot,
        signature,
      );

      // Mark as processed
      await this.queueManager.markAsProcessed(accountPubkey);

      // Add to processed events cache
      this.processedEvents.set(idempotencyKey, {
        accountPubkey,
        slot,
        signature,
      });

      // Trim cache if it gets too large
      if (this.processedEvents.size > 10000) {
        const keys = Array.from(this.processedEvents.keys());
        for (let i = 0; i < 1000; i++) {
          this.processedEvents.delete(keys[i]);
        }
      }

      logger.info('Successfully processed queue item', {
        accountPubkey,
        eventType,
      });
    } catch (error) {
      logger.error('Error processing queue item', {
        accountPubkey: item.accountPubkey,
        error,
      });

      // Mark as failed
      await this.queueManager.markAsFailed(item.accountPubkey, error);
    }
  }

  /**
   * Validate that the account is owned by our program
   */
  private validateAccountOwnership(accountData: any): boolean {
    // Check if the account owner matches our program ID
    return accountData.owner === this.programId;
  }

  /**
   * Generate a unique idempotency key for an event
   */
  private getIdempotencyKey(
    accountPubkey: string,
    slot: number,
    signature: string | null,
  ): string {
    return `${accountPubkey}:${slot}:${signature || 'null'}`;
  }

  /**
   * Update the sync status with the latest processed slot
   */
  private async updateSyncStatus(batch: any[]): Promise<void> {
    try {
      // Find the highest slot number in the batch
      const highestSlot = Math.max(...batch.map((item) => Number(item.slot)));
      const highestSlotItem = batch.find(
        (item) => Number(item.slot) === highestSlot,
      );

      // Update the sync status
      await db
        .insert(syncStatus)
        .values({
          component: 'queue_processor',
          lastProcessedSlot: highestSlot,
          lastProcessedSignature: highestSlotItem?.signature || null,
          lastProcessedTimestamp: Date.now(),
          accountsProcessed: batch.length,
          status: 'completed',
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: syncStatus.component,
          set: {
            lastProcessedSlot: sql`GREATEST(${syncStatus.lastProcessedSlot}, ${highestSlot})`,
            lastProcessedSignature: highestSlotItem?.signature || null,
            lastProcessedTimestamp: Date.now(),
            accountsProcessed: sql`${syncStatus.accountsProcessed} + ${batch.length}`,
            status: 'completed',
            updatedAt: new Date(),
          },
        });
    } catch (error) {
      logger.error('Error updating sync status', { error });
    }
  }

  /**
   * Get processor metrics
   */
  public async getProcessorMetrics(): Promise<{
    processedCount: number;
    failedCount: number;
    pendingCount: number;
    processingRate: number;
    averageProcessingTime: number;
  }> {
    // Get counts from database
    const processedCount = await db.query.processingQueue
      .findMany({
        where: eq(processingQueue.status, 'completed'),
        columns: { id: true },
      })
      .then((items) => items.length);

    const failedCount = await db.query.processingQueue
      .findMany({
        where: eq(processingQueue.status, 'failed'),
        columns: { id: true },
      })
      .then((items) => items.length);

    const pendingCount = await db.query.processingQueue
      .findMany({
        where: eq(processingQueue.status, 'pending'),
        columns: { id: true },
      })
      .then((items) => items.length);

    // Calculate processing rate (items per second)
    // This is a simplified calculation - in a real system you'd use a time window
    const processingRate = 0; // Placeholder

    // Calculate average processing time
    const averageProcessingTime = 0; // Placeholder

    return {
      processedCount,
      failedCount,
      pendingCount,
      processingRate,
      averageProcessingTime,
    };
  }

  /**
   * Shutdown the queue processor
   */
  public async shutdown(): Promise<void> {
    logger.info('Shutting down queue processor');

    this.stopProcessing();

    // Terminate all workers
    for (const worker of this.workers) {
      worker.terminate();
    }

    this.workers = [];

    logger.info('Queue processor shutdown complete');
  }
}
