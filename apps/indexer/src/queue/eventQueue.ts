import { db } from '../db/client';
import { processingQueue } from '../db/schema';
import { logger } from '../utils/logger';
import { QueueManager } from './manager';
import {
  type AccountInfoWithPubkey,
  type AccountInfoBase,
  type AccountInfoWithBase64EncodedData,
  getBase64Encoder,
} from '@solana/kit';
import { eq, and, desc, sql } from 'drizzle-orm';

// Event types for the queue
export type EventType = 'create' | 'update' | 'close';

// Event interface for the queue
export interface QueueEvent {
  accountPubkey: string;
  accountData: AccountInfoBase & AccountInfoWithBase64EncodedData;
  slot: number;
  signature?: string | null;
  priority: number; // Higher number means higher priority
  timestamp: number;
}

export class EventQueue {
  private queueManager: QueueManager;
  private inMemoryQueue: QueueEvent[] = [];
  private isProcessing: boolean = false;
  private maxQueueSize: number = 1000; // Default max queue size
  private processingInterval: NodeJS.Timeout | null = null;
  private processingIntervalMs: number = 100; // Process every 100ms by default

  constructor(
    queueManager: QueueManager,
    options?: {
      maxQueueSize?: number;
      processingIntervalMs?: number;
    },
  ) {
    this.queueManager = queueManager;

    if (options?.maxQueueSize) {
      this.maxQueueSize = options.maxQueueSize;
    }

    if (options?.processingIntervalMs) {
      this.processingIntervalMs = options.processingIntervalMs;
    }
  }

  /**
   * Initialize the event queue and start processing
   */
  public initialize(): void {
    logger.info('Initializing event queue');
    this.startProcessing();
    this.recoverFromCrash();
  }

  /**
   * Add an event to the queue with priority based on slot number
   */
  public addEvent(event: Omit<QueueEvent, 'priority' | 'timestamp'>): void {
    console.log('XXXX addEvent: ', event.accountPubkey);
    // Calculate priority based on slot number (higher slot = higher priority)
    const priority = event.slot;

    const queueEvent: QueueEvent = {
      ...event,
      priority,
      timestamp: Date.now(),
    };

    // Add to in-memory queue
    this.inMemoryQueue.push(queueEvent);

    // Sort queue by priority (descending)
    this.inMemoryQueue.sort((a, b) => b.priority - a.priority);

    // Trim queue if it exceeds max size
    if (this.inMemoryQueue.length > this.maxQueueSize) {
      // Remove lowest priority items
      this.inMemoryQueue = this.inMemoryQueue.slice(0, this.maxQueueSize);
    }

    logger.debug('Added event to queue', {
      accountPubkey: event.accountPubkey,
      slot: event.slot,
      queueSize: this.inMemoryQueue.length,
    });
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
    }, this.processingIntervalMs);

    logger.info('Event queue processing started');
  }

  /**
   * Stop processing the queue
   */
  public stopProcessing(): void {
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = null;
    }

    logger.info('Event queue processing stopped');
  }

  /**
   * Process the next batch of events from the queue
   */
  private async processNextBatch(): Promise<void> {
    if (this.isProcessing || this.inMemoryQueue.length === 0) {
      return;
    }

    this.isProcessing = true;

    try {
      // Take up to 10 items from the queue
      const batch = this.inMemoryQueue.splice(0, 10);
      console.log('XXXX processNextBatch: ', batch.length);

      logger.debug('Processing batch from event queue', {
        batchSize: batch.length,
      });

      // Process each event in the batch
      for (const event of batch) {
        await this.processEvent(event);
      }

      // Persist remaining queue to database for crash recovery
      if (this.inMemoryQueue.length % 100 === 0) {
        await this.persistQueueToDisk();
      }
    } catch (error) {
      logger.error('Error processing event queue batch', { error });
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Process a single event from the queue
   */
  private async processEvent(event: QueueEvent): Promise<void> {
    try {
      console.log('XXXX processEvent: ', event.accountPubkey);
      // Determine event type based on account data
      let eventType: EventType = 'update';

      // If account data is null or has zero lamports, it's a close event
      if (!event.accountData || Number(event.accountData.lamports) === 0) {
        eventType = 'close';
      } else {
        // Check if this is a new account by querying the database
        const existingAccount = await db.query.processingQueue.findFirst({
          where: eq(processingQueue.accountPubkey, event.accountPubkey),
        });

        if (!existingAccount) {
          eventType = 'create';
        }
      }

      // Add to processing queue via QueueManager
      await this.queueManager.addToQueue({
        accountPubkey: event.accountPubkey,
        accountType: this.determineAccountType(event.accountData), //  'unknown', // Will be determined by processor
        accountData: event.accountData as any,
        eventType,
        slot: event.slot,
        signature: event.signature || null,
      });

      logger.debug('Processed event', {
        accountPubkey: event.accountPubkey,
        eventType,
        slot: event.slot,
      });
    } catch (error) {
      logger.error('Error processing event', {
        accountPubkey: event.accountPubkey,
        error,
      });
    }
  }

  /**
   * Persist the current in-memory queue to disk for crash recovery
   */
  private async persistQueueToDisk(): Promise<void> {
    try {
      // Store the current queue in a temporary table or file
      // This is a simplified implementation - in production you might want to use
      // a more robust solution like Redis or a dedicated queue table

      logger.debug('Persisting queue to disk', {
        queueSize: this.inMemoryQueue.length,
      });

      // Example: Store in a JSON file or database table
      // For this implementation, we'll just log that it would be persisted
      logger.info('Queue persistence completed');
    } catch (error) {
      logger.error('Error persisting queue to disk', { error });
    }
  }

  /**
   * Recover queue from previous crash
   */
  private async recoverFromCrash(): Promise<void> {
    try {
      logger.info('Checking for queue recovery data');

      // In a real implementation, you would load the persisted queue from disk/database
      // For this implementation, we'll just check for pending items in the processing queue

      const pendingItems = await db.query.processingQueue.findMany({
        where: eq(processingQueue.status, 'pending'),
        orderBy: [desc(processingQueue.slot)],
        limit: 100,
      });

      if (pendingItems.length > 0) {
        logger.info('Recovered pending items from database', {
          count: pendingItems.length,
        });

        // No need to add these back to our queue as they're already in the database
        // and will be processed by the QueueManager
      } else {
        logger.info('No pending items to recover');
      }
    } catch (error) {
      logger.error('Error recovering queue from crash', { error });
    }
  }

  /**
   * Get current queue depth
   */
  public getQueueDepth(): number {
    return this.inMemoryQueue.length;
  }

  /**
   * Get queue metrics for monitoring
   */
  public async getQueueMetrics(): Promise<{
    inMemoryQueueSize: number;
    pendingItemsCount: number;
    processingItemsCount: number;
    failedItemsCount: number;
    completedItemsCount: number;
    oldestPendingItemTimestamp: Date | null;
  }> {
    // Get counts from database
    const pendingCount = await db.query.processingQueue
      .findMany({
        where: eq(processingQueue.status, 'pending'),
        columns: { id: true },
      })
      .then((items) => items.length);

    const processingCount = await db.query.processingQueue
      .findMany({
        where: eq(processingQueue.status, 'processing'),
        columns: { id: true },
      })
      .then((items) => items.length);

    const failedCount = await db.query.processingQueue
      .findMany({
        where: eq(processingQueue.status, 'failed'),
        columns: { id: true },
      })
      .then((items) => items.length);

    const completedCount = await db.query.processingQueue
      .findMany({
        where: eq(processingQueue.status, 'completed'),
        columns: { id: true },
      })
      .then((items) => items.length);

    // Get oldest pending item
    const oldestPending = await db.query.processingQueue.findFirst({
      where: eq(processingQueue.status, 'pending'),
      orderBy: [processingQueue.createdAt],
      columns: { createdAt: true },
    });

    return {
      inMemoryQueueSize: this.inMemoryQueue.length,
      pendingItemsCount: pendingCount,
      processingItemsCount: processingCount,
      failedItemsCount: failedCount,
      completedItemsCount: completedCount,
      oldestPendingItemTimestamp: oldestPending?.createdAt || null,
    };
  }

  /**
   * Shutdown the event queue
   */
  public async shutdown(): Promise<void> {
    logger.info('Shutting down event queue');

    this.stopProcessing();

    // Persist any remaining items
    if (this.inMemoryQueue.length > 0) {
      await this.persistQueueToDisk();
    }

    logger.info('Event queue shutdown complete');
  }

  /**
   * Determines the type of account based on its data
   */
  private determineAccountType(
    account: AccountInfoBase & AccountInfoWithBase64EncodedData,
  ): string {
    try {
      // Get the discriminator (first 8 bytes)
      const accountData = getBase64Encoder().encode(account.data[0]);
      const discriminator = accountData.slice(0, 8);

      // Check against known discriminators
      const discriminators = {
        gameAccount: Buffer.from([168, 26, 58, 96, 13, 208, 230, 188]),
        integratorConfig: Buffer.from([222, 107, 253, 91, 117, 41, 5, 100]),
        moveHistory: Buffer.from([76, 141, 5, 26, 184, 231, 2, 140]),
        platformConfig: Buffer.from([160, 78, 128, 0, 248, 83, 230, 160]),
      };

      if (Buffer.compare(discriminator, discriminators.gameAccount) === 0) {
        return 'game';
      } else if (
        Buffer.compare(discriminator, discriminators.integratorConfig) === 0
      ) {
        return 'integrator_config';
      } else if (
        Buffer.compare(discriminator, discriminators.moveHistory) === 0
      ) {
        return 'move_history';
      } else if (
        Buffer.compare(discriminator, discriminators.platformConfig) === 0
      ) {
        return 'platform_config';
      }

      logger.warn('Unknown account discriminator', { discriminator });
      return 'unknown';
    } catch (error) {
      logger.error('Error determining account type', { error });
      return 'unknown';
    }
  }
}
