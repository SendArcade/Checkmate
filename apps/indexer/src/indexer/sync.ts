import { env } from '../config';
import { db } from '../db/client';
import { syncStatus } from '../db/schema';
import { QueueManager } from '../queue/manager';
import { logger } from '../utils/logger';
// Add these imports
import {
  AccountInfoBase,
  AccountInfoWithBase64EncodedData,
  AccountInfoWithPubkey,
  Address,
  address,
  getBase64Encoder,
  SolanaRpcApi,
} from '@solana/kit';
import { eq } from 'drizzle-orm';

export class HistoricalSync {
  private rpc: SolanaRpcApi;
  private programId: Address;
  private queueManager: QueueManager;
  private maxRetries = 3;

  constructor(
    rpc: SolanaRpcApi,
    programId: string,
    queueManager: QueueManager,
  ) {
    this.rpc = rpc;
    this.programId = address(programId);
    this.queueManager = queueManager;
  }

  /**
   * Fetches all program accounts and adds them to the processing queue
   */
  async syncAllAccounts(): Promise<void> {
    try {
      logger.info('Starting historical sync of all program accounts');

      // Check if we have a checkpoint to resume from
      const checkpoint = await this.getLastCheckpoint();

      // Initialize or update the sync status
      if (!checkpoint) {
        await this.initializeCheckpoint();
      } else if (checkpoint.status === 'error') {
        logger.info('Resuming from previous error state', {
          lastProcessedSlot: checkpoint.lastProcessedSlot,
          accountsProcessed: checkpoint.accountsProcessed,
        });
      } else if (checkpoint.status === 'synced') {
        logger.info('Historical sync already completed');
        return;
      }

      // Fetch all program accounts
      const accounts = await this.fetchProgramAccountsWithRetry();
      logger.info(`Fetched ${accounts.length} program accounts`);

      // Process accounts in batches
      const batchSize = env.solana.batchSize || 100;
      for (let i = 0; i < accounts.length; i += batchSize) {
        const batch = accounts.slice(i, i + batchSize);
        await this.processBatch(batch);

        // Update checkpoint after each batch
        await this.updateCheckpoint({
          accountsProcessed: i + batch.length,
          totalAccounts: accounts.length,
          status: i + batch.length >= accounts.length ? 'synced' : 'syncing',
          // TODO check
          lastProcessedSlot: 0, //batch[batch.length - 1].account.slot,
        });

        logger.info(
          `Processed batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(accounts.length / batchSize)}`,
        );
      }

      // Mark sync as completed
      await this.updateCheckpoint({
        accountsProcessed: accounts.length,
        totalAccounts: accounts.length,
        status: 'synced',
        completedAt: new Date(),
      });

      logger.info('Historical sync completed successfully');
    } catch (error: any) {
      logger.error('Error during historical sync', { error });

      // Update checkpoint with error status
      await this.updateCheckpoint({
        status: 'error',
        errorMessage: error?.message || 'Unknown error during historical sync',
      });

      throw error;
    }
  }

  /**
   * Fetches all accounts owned by the program with retry logic
   */
  private async fetchProgramAccountsWithRetry(
    retryCount = 0,
  ): Promise<
    Array<
      AccountInfoWithPubkey<AccountInfoBase & AccountInfoWithBase64EncodedData>
    >
  > {
    try {
      return await this.fetchProgramAccounts();
    } catch (error) {
      if (retryCount >= this.maxRetries) {
        logger.error('Max retries reached for fetching program accounts', {
          error,
        });
        throw error;
      }

      const delay = Math.pow(2, retryCount) * 1000; // Exponential backoff
      logger.warn(
        `Retrying fetchProgramAccounts in ${delay}ms (attempt ${retryCount + 1}/${this.maxRetries})`,
      );

      await new Promise((resolve) => setTimeout(resolve, delay));
      return this.fetchProgramAccountsWithRetry(retryCount + 1);
    }
  }

  /**
   * Fetches all accounts owned by the program
   */
  private async fetchProgramAccounts(): Promise<
    Array<
      AccountInfoWithPubkey<AccountInfoBase & AccountInfoWithBase64EncodedData>
    >
  > {
    try {
      const accounts = await this.rpc
        .getProgramAccounts(this.programId, {
          commitment: 'confirmed',
          encoding: 'base64',
        })
        // @ts-expect-error
        .send();

      // return accounts.map((acc) => {
      //   return {
      //     executable: acc.account.executable,
      //     lamports: acc.account.lamports,
      //     programAddress: acc.account.owner,
      //     space: acc.account.space,
      //     address: acc.pubkey,
      //     data: getBase64Encoder().encode(acc.account.data[0]),
      //   } as EncodedAccount;
      // });

      return accounts;
    } catch (error) {
      console.error(error);
      logger.error('Error fetching program accounts', { error });
      throw error;
    }
  }

  /**
   * Processes a batch of accounts
   */
  private async processBatch(
    accounts: Array<
      AccountInfoWithPubkey<AccountInfoBase & AccountInfoWithBase64EncodedData>
    >,
  ) {
    try {
      // Add each account to the processing queue
      for (const account of accounts) {
        await this.queueManager.addToQueue({
          accountPubkey: account.pubkey.toString(),
          accountType: this.determineAccountType(account),
          accountData: account.account,
          eventType: 'create', // Assume all accounts in historical sync are creates
          // TODO
          slot: 0, //account.slot,
          signature: null, // We don't have signature for historical sync
        });
      }
    } catch (error) {
      logger.error('Error processing batch', { error });
      throw error;
    }
  }

  /**
   * Determines the type of account based on its data
   */
  private determineAccountType(
    account: AccountInfoWithPubkey<
      AccountInfoBase & AccountInfoWithBase64EncodedData
    >,
  ): string {
    try {
      // Get the discriminator (first 8 bytes)
      const accountData = getBase64Encoder().encode(account.account.data[0]);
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

  /**
   * Initializes a new checkpoint in the database
   */
  private async initializeCheckpoint() {
    try {
      logger.info('Initializing new checkpoint for historical sync');

      await db.insert(syncStatus).values({
        component: 'historical_sync',
        status: 'syncing',
        accountsProcessed: 0,
        startedAt: new Date(),
      });

      logger.info('Checkpoint initialized');
    } catch (error) {
      logger.error('Error initializing checkpoint', { error });
      throw error;
    }
  }

  /**
   * Gets the last checkpoint from the database
   */
  private async getLastCheckpoint() {
    try {
      const checkpoint = await db.query.syncStatus.findFirst({
        // @ts-expect-error
        where: (table, { eq }) => eq(table.component, 'historical_sync'),
      });

      return checkpoint;
    } catch (error) {
      logger.error('Error getting last checkpoint', { error });
      return null;
    }
  }

  /**
   * Updates the checkpoint in the database
   */
  private async updateCheckpoint(data: {
    accountsProcessed?: number;
    totalAccounts?: number;
    status?: string;
    lastProcessedSlot?: number;
    lastProcessedSignature?: string;
    errorMessage?: string;
    completedAt?: Date;
  }) {
    try {
      logger.info('Updating checkpoint', { data });

      // Update checkpoint in database
      await db
        .update(syncStatus)
        .set({
          ...(data.accountsProcessed !== undefined && {
            accountsProcessed: data.accountsProcessed,
          }),
          ...(data.status && { status: data.status }),
          ...(data.lastProcessedSlot && {
            lastProcessedSlot: data.lastProcessedSlot,
          }),
          ...(data.lastProcessedSignature && {
            lastProcessedSignature: data.lastProcessedSignature,
          }),
          ...(data.errorMessage && { errorMessage: data.errorMessage }),
          ...(data.completedAt && { completedAt: data.completedAt }),
          updatedAt: new Date(),
        })
        .where(eq(syncStatus.component, 'historical_sync'));

      logger.info('Checkpoint updated successfully');
    } catch (error) {
      logger.error('Error updating checkpoint', { error });
      // Don't throw here to prevent cascading failures
    }
  }
}
