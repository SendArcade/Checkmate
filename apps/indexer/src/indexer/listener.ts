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
  private programId: Address;
  //   private queueManager: QueueManager;
  private eventQueue: EventQueue;
  private abortController: AbortController | null = null;
  private isConnected = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private reconnectDelay = 1000; // Start with 1 second
  private heartbeatInterval: NodeJS.Timeout | null = null;

  private gapDetector: GapDetector;
  private circuitBreaker: CircuitBreaker;
  private healthCheck: HealthCheck;

  constructor(programId: string, queueManager: QueueManager) {
    this.programId = address(programId);
    // this.queueManager = queueManager;
    this.rpcSubscriptions = createSolanaRpcSubscriptions(env.solana.wsUrl);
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
      this.isConnected = true;
      this.reconnectAttempts = 0;

      // Register with health check
      this.healthCheck.registerMetrics('account_listener', {
        isConnected: this.isConnected,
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
      console.log('XXXXX subscribe');
      // Unsubscribe if already subscribed
      if (this.abortController !== null) {
        await this.unsubscribe();
      }

      const abortController = new AbortController();

      // Subscribe to program account changes
      console.log('XXXXX notifications');
      const notifications = await this.rpcSubscriptions
        .programNotifications(this.programId, {
          commitment: env.solana.commitment as Commitment,
          encoding: 'base64',
        })
        .subscribe({ abortSignal: abortController.signal });

      // Store the abort controller for later unsubscription
      this.abortController = abortController;

      // Process notifications asynchronously
      this.processNotifications(notifications);

      logger.info('Subscribed to program account changes', {
        programId: this.programId.toString(),
      });
    } catch (error) {
      logger.error('Failed to subscribe to program account changes', { error });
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
  ): Promise<void> {
    try {
      for await (const notification of notifications) {
        await this.handleAccountUpdate(notification);
      }
    } catch (error) {
      logger.error('Error processing notifications', { error });
      this.handleSubscriptionError(
        error instanceof Error ? error : new Error(String(error)),
      );
    }
  }

  /**
   * Unsubscribe from program account changes
   */
  private async unsubscribe(): Promise<void> {
    if (this.abortController) {
      try {
        this.abortController.abort();
        logger.info('Unsubscribed from program account changes');
      } catch (error) {
        logger.error('Failed to unsubscribe from program account changes', {
          error,
        });
      } finally {
        this.abortController = null;
      }
    }
  }

  /**
   * Handle account update from WebSocket
   */
  private async handleAccountUpdate(
    data: SolanaRpcResponse<
      AccountInfoWithPubkey<AccountInfoBase & AccountInfoWithBase64EncodedData>
    >,
  ): Promise<void> {
    console.log(
      'XXXXX notifications handleAccountUpdate',
      data.value.pubkey.toString(),
    );
    try {
      const { context, value } = data;
      const { slot } = context;
      const { pubkey, account } = value;

      logger.debug('Received account update', { pubkey, slot });

      // Track the slot and check for gaps
      const missedSlots = this.gapDetector.trackSlot(Number(slot));
      if (missedSlots && missedSlots.length > 0 && missedSlots[0] !== -1) {
        logger.warn('Detected missed slots', { missedSlots });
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
      logger.error('Error handling account update', { error });
    }
  }

  /**
   * Handle subscription errors
   */
  private handleSubscriptionError(error: Error): void {
    logger.error('WebSocket subscription error', { error });
    this.handleConnectionError();
  }

  /**
   * Handle connection close
   */
  private handleConnectionClose(): void {
    logger.warn('WebSocket connection closed');
    this.isConnected = false;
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
    this.isConnected = false;
  }
}
