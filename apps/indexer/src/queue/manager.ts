import { db } from '../db/client';
import { processingQueue } from '../db/schema';
import { logger } from '../utils/logger';
import type {
  AccountInfoBase,
  AccountInfoWithBase64EncodedData,
} from '@solana/kit';
import { eq, and, sql } from 'drizzle-orm';

export interface QueueItem {
  accountPubkey: string;
  accountType: string;
  accountData: AccountInfoBase & AccountInfoWithBase64EncodedData;
  eventType: 'create' | 'update' | 'close';
  slot: number;
  signature: string | null;
}

export class QueueManager {
  /**
   * Adds an item to the processing queue
   */
  async addToQueue(item: QueueItem): Promise<void> {
    try {
      logger.info('Adding item to queue', {
        accountPubkey: item.accountPubkey,
        accountType: item.accountType,
      });

      item = {
        ...item,
        accountData: {
          ...item.accountData,
          lamports: Number(item.accountData.lamports) as any,
          space: Number(item.accountData.space) as any,
          rentEpoch: Number(item.accountData.rentEpoch) as any,
        },
      };

      // Check if the item already exists
      const existingItem = await db.query.processingQueue.findFirst({
        where: and(
          eq(processingQueue.accountPubkey, item.accountPubkey),
          // eq(processingQueue.slot, item.slot),
        ),
      });

      if (existingItem) {
        // Update existing item
        await db
          .update(processingQueue)
          .set({
            accountData: item.accountData,
            eventType: item.eventType as any,
            signature: item.signature,
            status: 'pending',
            retryCount: 0,
            errorMessage: null,
            createdAt: new Date(),
          })
          .where(
            and(
              eq(processingQueue.accountPubkey, item.accountPubkey),
              eq(processingQueue.slot, item.slot),
            ),
          );
      } else {
        // Insert new item
        await db.insert(processingQueue).values({
          accountPubkey: item.accountPubkey,
          accountType: item.accountType,
          accountData: item.accountData,
          eventType: item.eventType as any,
          slot: item.slot,
          signature: item.signature,
          status: 'pending',
        });
      }

      logger.info('Item added to queue', { accountPubkey: item.accountPubkey });
    } catch (error) {
      console.error(error);
      logger.error('Error adding item to queue', {
        accountPubkey: item.accountPubkey,
        error,
      });
      throw error;
    }
  }

  /**
   * Gets the next batch of items from the queue
   */
  async getNextBatch(batchSize: number): Promise<QueueItem[]> {
    try {
      // Get next batch from database using FOR UPDATE SKIP LOCKED
      const items = await db.execute(
        sql`
          UPDATE ${processingQueue}
          SET 
            status = 'processing',
            processing_started_at = CURRENT_TIMESTAMP
          WHERE id IN (
            SELECT id FROM ${processingQueue}
            WHERE status = 'pending'
            ORDER BY created_at ASC
            LIMIT ${batchSize}
            FOR UPDATE SKIP LOCKED
          )
          RETURNING account_pubkey, account_type, account_data, event_type, slot, signature
        `,
      );

      return items.map((item) => ({
        accountPubkey: item.account_pubkey,
        accountType: item.account_type,
        accountData: item.account_data,
        eventType: item.event_type as 'create' | 'update' | 'close',
        slot: Number(item.slot),
        signature: item.signature,
      })) as any;
    } catch (error) {
      logger.error('Error getting next batch from queue', { error });
      throw error;
    }
  }

  /**
   * Marks an item as processed in the queue
   */
  async markAsProcessed(accountPubkey: string): Promise<void> {
    try {
      logger.info('Marking item as processed', { accountPubkey });

      // Update status in database
      await db
        .update(processingQueue)
        .set({
          status: 'completed',
          processedAt: new Date(),
        })
        .where(
          and(
            eq(processingQueue.accountPubkey, accountPubkey),
            eq(processingQueue.status, 'processing'),
          ),
        );

      logger.info('Item marked as processed', { accountPubkey });
    } catch (error) {
      logger.error('Error marking item as processed', { accountPubkey, error });
      throw error;
    }
  }

  /**
   * Marks an item as failed in the queue
   */
  async markAsFailed(accountPubkey: string, error: any): Promise<void> {
    try {
      logger.error('Marking item as failed', { accountPubkey, error });

      // Get the current item to check retry count
      const item = await db.query.processingQueue.findFirst({
        where: and(
          eq(processingQueue.accountPubkey, accountPubkey),
          eq(processingQueue.status, 'processing'),
        ),
      });

      if (!item) {
        logger.warn('Failed item not found in processing state', {
          accountPubkey,
        });
        return;
      }

      // Update status based on retry count
      await db
        .update(processingQueue)
        .set({
          status:
            item.retryCount && item.retryCount >= (item.maxRetries || 3) - 1
              ? 'failed'
              : 'pending',
          retryCount: (item.retryCount || 0) + 1,
          errorMessage: error.toString(),
          processingStartedAt: null,
        })
        .where(
          and(
            eq(processingQueue.accountPubkey, accountPubkey),
            eq(processingQueue.status, 'processing'),
          ),
        );

      logger.info('Item marked as failed', { accountPubkey });
    } catch (err) {
      logger.error('Error marking item as failed', {
        accountPubkey,
        error: err,
      });
      throw err;
    }
  }
}
