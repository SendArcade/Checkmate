import env from '../config/env';
import { EventQueue } from '../queue/eventQueue';
import { QueueManager } from '../queue/manager';
import { CircuitBreaker } from '../utils/circuitBreaker';
import { HealthCheck } from '../utils/healthCheck';
import { logger } from '../utils/logger';
import { GapDetector } from './gapDetector';
import {
  createSolanaRpcSubscriptions,
  RpcSubscriptions,
  SolanaRpcSubscriptionsApi,
  address,
  Address,
  AccountInfoWithPubkey,
  Commitment,
  SolanaRpcResponse,
  AccountInfoBase,
  AccountInfoWithBase64EncodedData,
} from '@solana/kit';

export class AccountListener {
  private rpcSubscriptions: RpcSubscriptions<SolanaRpcSubscriptionsApi>;
  private erRpcSubscriptions: RpcSubscriptions<SolanaRpcSubscriptionsApi>;
  private programId: Address;
  private eventQueue: EventQueue;

  private rpcAbortController: AbortController | null = null;
  private erAbortController: AbortController | null = null;

  private isRpcConnected = false;
  private isErRpcConnected = false;

  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private reconnectDelay = 1000; // Start with 1 second
  private heartbeatInterval: NodeJS.Timeout | null = null;

  private gapDetector: GapDetector;
  private circuitBreaker: CircuitBreaker;
  private healthCheck: HealthCheck;

  constructor(programId: string, queueManager: QueueManager) {
    this.programId = address(programId);
    this.rpcSubscriptions = createSolanaRpcSubscriptions(env.solana.wsUrl);
    this.erRpcSubscriptions = createSolanaRpcSubscriptions(env.solana.erWsUrl);

    this.eventQueue = new EventQueue(queueManager, {
      maxQueueSize: 5000, // Allow up to 5000 events in memory
      processingIntervalMs: 50, // Process every 50ms for lower latency
    });

    // Initialize gap detector and circuit breaker
    this.gapDetector = new GapDetector('account_listener');
    this.circuitBreaker = new CircuitBreaker({
      name: 'websocket_connection',
      failureThreshold: 3,
      resetTimeout: 10000, // 10 seconds
    });
    this.healthCheck = HealthCheck.getInstance();
  }

  /**
   * Initialize the WebSocket connection and subscribe to program account changes
   */
  async initialize(): Promise<void> {
    try {
      logger.info('Initializing WebSocket connection', {
        wsUrl: env.solana.wsUrl,
      });

      // Initialize the gap detector
      await this.gapDetector.initialize();

      // Initialize the event queue
      this.eventQueue.initialize();

      // Then subscribe to account updates using the circuit breaker
      await this.circuitBreaker.execute(async () => {
        await this.subscribe();
      });

      this.startHeartbeat();
      this.isRpcConnected = true;
      this.isErRpcConnected = true;
      this.reconnectAttempts = 0;

      // Register with health check
      this.healthCheck.registerMetrics('account_listener', {
        isRpcConnected: this.isRpcConnected,
        isErRpcConnected: this.isErRpcConnected,
        reconnectAttempts: this.reconnectAttempts,
        gapDetector: this.gapDetector.getMetrics(),
        circuitBreaker: this.circuitBreaker.getMetrics(),
      });

      logger.info('WebSocket connection initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize WebSocket connection', { error });
      this.handleConnectionError();
    }
  }

  /**
   * Subscribe to program account changes
   */
  private async subscribe(): Promise<void> {
    try {
      console.log('SUBSCRIBE TO BOTH WEBSOCKETS');

      await this.unsubscribe();

      await Promise.all([this.subscribeToRpc(), this.subscribeToReRpc()]);

      logger.info('Subscribed to both RPC sources', {
        programId: this.programId.toString(),
      });
    } catch (error) {
      logger.error('Failed to subscribe to program account changes', { error });
      throw error;
    }
  }

  /**
   * Subscribe to primary RPC source
   */
  private async subscribeToRpc(): Promise<void> {
    try {
      const abortController = new AbortController();
      this.rpcAbortController = abortController;

      const notifications = await this.rpcSubscriptions
        .programNotifications(this.programId, {
          commitment: env.solana.commitment as Commitment,
          encoding: 'base64',
        })
        .subscribe({ abortSignal: abortController.signal });

      this.isRpcConnected = true;
      this.processNotifications(notifications, 'rpc');

      logger.info('Primary RPC subscription established');
    } catch (error) {
      console.error(error);
      this.isRpcConnected = false;
      logger.error('Failed to subscribe to primary RPC', { error });
      throw error;
    }
  }

  /**
   * Subscribe to secondary RPC source
   */
  private async subscribeToReRpc(): Promise<void> {
    try {
      const abortController = new AbortController();
      this.erAbortController = abortController;

      const notifications = await this.erRpcSubscriptions
        .programNotifications(this.programId, {
          commitment: env.solana.commitment as Commitment,
          encoding: 'base64',
        })
        .subscribe({ abortSignal: abortController.signal });

      this.isErRpcConnected = true;
      this.processNotifications(notifications, 'reRpc');

      logger.info('Secondary RPC subscription established');
    } catch (error) {
      this.isErRpcConnected = false;
      logger.error('Failed to subscribe to secondary RPC', { error });
      throw error;
    }
  }

  /**
   * Process notifications from the subscription
   */
  private async processNotifications(
    notifications: AsyncIterable<
      SolanaRpcResponse<
        AccountInfoWithPubkey<
          AccountInfoBase & AccountInfoWithBase64EncodedData
        >
      >
    >,
    source: 'rpc' | 'reRpc',
  ): Promise<void> {
    try {
      for await (const notification of notifications) {
        await this.handleAccountUpdate(notification, source);
      }
    } catch (error) {
      logger.error(`Error processing notifications from ${source}`, {
        error,
        source,
      });
      this.handleSubscriptionError(
        error instanceof Error ? error : new Error(String(error)),
        source,
      );
    }
  }

  /**
   * Unsubscribe from program account changes
   */
  private async unsubscribe(): Promise<void> {
    const unsubscribePromises: Array<Promise<void>> = [];

    if (this.rpcAbortController) {
      unsubscribePromises.push(
        (async () => {
          try {
            this.rpcAbortController!.abort();
            this.isRpcConnected = false;
            logger.info('Unsubscribed from RPC');
          } catch (error) {
            logger.error('Failed to unsubscribe from RPC', { error });
          } finally {
            this.rpcAbortController = null;
          }
        })(),
      );
    }

    if (this.erAbortController) {
      unsubscribePromises.push(
        (async () => {
          try {
            this.erAbortController!.abort();
            this.isErRpcConnected = false;
            logger.info('Unsubscribed from ER RPC');
          } catch (error) {
            logger.error('Failed to unsubscribe from ER RPC', { error });
          } finally {
            this.erAbortController = null;
          }
        })(),
      );
    }

    await Promise.all(unsubscribePromises);
  }

  /**
   * Handle account update from WebSocket
   */
  private async handleAccountUpdate(
    data: SolanaRpcResponse<
      AccountInfoWithPubkey<AccountInfoBase & AccountInfoWithBase64EncodedData>
    >,
    source: 'rpc' | 'reRpc',
  ): Promise<void> {
    try {
      const { context, value } = data;
      const { slot } = context;
      const { pubkey, account } = value;

      logger.debug('Received account update', {
        pubkey,
        slot: slot.toString(),
      });

      // Track the slot and check for gaps
      const missedSlots = this.gapDetector.trackSlot(Number(slot));
      if (missedSlots && missedSlots.length > 0 && missedSlots[0] !== -1) {
        logger.error('Detected missed slots', { missedSlots });
        // In a production system, you might want to request these missed slots
        // from the RPC server or mark them for special handling
      }

      // Periodically save the gap detector state
      if (Number(slot) % 100 === 0) {
        // Save every 100 slots
        await this.gapDetector.saveState();
      }

      // Add to event queue
      this.eventQueue.addEvent({
        accountPubkey: pubkey.toString(),
        accountData: account,
        slot: Number(slot),
        signature: null, // WebSocket updates don't include signatures
      });
    } catch (error) {
      console.error(error);
      // logger.error('Error handling account update', { error });
    }
  }

  /**
   * Handle subscription errors
   */
  /**
   * Handle subscription errors
   */
  private handleSubscriptionError(error: Error, source: 'rpc' | 'reRpc'): void {
    logger.error(`WebSocket subscription error from ${source}`, {
      error,
      source,
    });

    if (source === 'rpc') {
      this.isRpcConnected = false;
    } else {
      this.isErRpcConnected = false;
    }

    // Only trigger full reconnection if both connections are down
    if (!this.isRpcConnected && !this.isErRpcConnected) {
      this.handleConnectionError();
    } else {
      logger.info(
        `Continuing with ${source === 'rpc' ? 'secondary' : 'primary'} connection`,
      );
    }
  }

  /**
   * Handle connection close
   */
  private handleConnectionClose(): void {
    logger.warn('WebSocket connection closed');
    this.isRpcConnected = false;
    this.isErRpcConnected = false;
    this.stopHeartbeat();
    this.handleConnectionError();
  }

  /**
   * Handle connection errors with exponential backoff
   */
  private handleConnectionError(): void {
    // Update health status
    this.healthCheck.updateStatus('degraded');

    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = Math.min(
        30000,
        this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1),
      );

      logger.info('Attempting to reconnect', {
        attempt: this.reconnectAttempts,
        maxAttempts: this.maxReconnectAttempts,
        delay,
      });

      setTimeout(() => this.initialize(), delay);
    } else {
      logger.error('Maximum reconnection attempts reached, giving up');
      this.healthCheck.updateStatus('unhealthy');
      // Here you might want to implement a fallback strategy or alert system
    }
  }

  /**
   * Start heartbeat to maintain connection
   */
  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatInterval = setInterval(async () => {
      try {
        // Ping the server to keep the connection alive
        // const slotSubscription = this.rpcSubscriptions.slotNotifications();
        // const id = await slotSubscription.subscribe();
        // await this.rpcSubscriptions.unsubscribe(id);
        logger.debug('Heartbeat successful');
      } catch (error) {
        logger.error('Heartbeat failed', { error });
        this.handleConnectionError();
      }
    }, 30000); // Every 30 seconds
  }

  /**
   * Stop heartbeat
   */
  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  /**
   * Get queue metrics for monitoring
   */
  public async getQueueMetrics() {
    const queueMetrics = await this.eventQueue.getQueueMetrics();
    return {
      ...queueMetrics,
      gapDetector: this.gapDetector.getMetrics(),
    };
  }

  /**
   * Shutdown the listener
   */
  async shutdown(): Promise<void> {
    logger.info('Shutting down account listener');
    this.stopHeartbeat();
    await this.unsubscribe();
    await this.gapDetector.saveState();
    await this.eventQueue.shutdown();
    this.isRpcConnected = false;
    this.isErRpcConnected = false;
  }
}
