import { logger } from './logger';

enum CircuitState {
  CLOSED = 'CLOSED',   // Normal operation, requests allowed
  OPEN = 'OPEN',       // Circuit is open, requests are not allowed
  HALF_OPEN = 'HALF_OPEN', // Testing if service is back online
}

export class CircuitBreaker {
  private state: CircuitState = CircuitState.CLOSED;
  private failureCount: number = 0;
  private successCount: number = 0;
  private lastFailureTime: number = 0;
  private readonly failureThreshold: number;
  private readonly resetTimeout: number;
  private readonly successThreshold: number;
  private readonly name: string;
  
  constructor(options: {
    name: string;
    failureThreshold?: number;
    resetTimeout?: number;
    successThreshold?: number;
  }) {
    this.name = options.name;
    this.failureThreshold = options.failureThreshold || 5;
    this.resetTimeout = options.resetTimeout || 30000; // 30 seconds
    this.successThreshold = options.successThreshold || 2;
  }
  
  /**
   * Execute a function with circuit breaker protection
   */
  public async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === CircuitState.OPEN) {
      // Check if it's time to try again
      const now = Date.now();
      if (now - this.lastFailureTime >= this.resetTimeout) {
        this.toHalfOpen();
      } else {
        throw new Error(`Circuit breaker [${this.name}] is OPEN`);
      }
    }
    
    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }
  
  /**
   * Handle successful execution
   */
  private onSuccess(): void {
    if (this.state === CircuitState.HALF_OPEN) {
      this.successCount++;
      if (this.successCount >= this.successThreshold) {
        this.toClose();
      }
    } else if (this.state === CircuitState.CLOSED) {
      // Reset failure count on success in closed state
      this.failureCount = 0;
    }
  }
  
  /**
   * Handle execution failure
   */
  private onFailure(): void {
    this.lastFailureTime = Date.now();
    
    if (this.state === CircuitState.HALF_OPEN) {
      this.toOpen();
    } else if (this.state === CircuitState.CLOSED) {
      this.failureCount++;
      if (this.failureCount >= this.failureThreshold) {
        this.toOpen();
      }
    }
  }
  
  /**
   * Transition to OPEN state
   */
  private toOpen(): void {
    if (this.state !== CircuitState.OPEN) {
      logger.warn(`Circuit breaker [${this.name}] changed state from ${this.state} to OPEN`);
      this.state = CircuitState.OPEN;
      this.successCount = 0;
    }
  }
  
  /**
   * Transition to HALF_OPEN state
   */
  private toHalfOpen(): void {
    if (this.state !== CircuitState.HALF_OPEN) {
      logger.info(`Circuit breaker [${this.name}] changed state from ${this.state} to HALF_OPEN`);
      this.state = CircuitState.HALF_OPEN;
      this.successCount = 0;
    }
  }
  
  /**
   * Transition to CLOSED state
   */
  private toClose(): void {
    if (this.state !== CircuitState.CLOSED) {
      logger.info(`Circuit breaker [${this.name}] changed state from ${this.state} to CLOSED`);
      this.state = CircuitState.CLOSED;
      this.failureCount = 0;
      this.successCount = 0;
    }
  }
  
  /**
   * Reset the circuit breaker to CLOSED state
   */
  public reset(): void {
    this.state = CircuitState.CLOSED;
    this.failureCount = 0;
    this.successCount = 0;
    this.lastFailureTime = 0;
    logger.info(`Circuit breaker [${this.name}] has been reset`);
  }
  
  /**
   * Get the current state of the circuit breaker
   */
  public getState(): CircuitState {
    return this.state;
  }
  
  /**
   * Get circuit breaker metrics
   */
  public getMetrics(): {
    state: CircuitState;
    failureCount: number;
    successCount: number;
    lastFailureTime: number;
  } {
    return {
      state: this.state,
      failureCount: this.failureCount,
      successCount: this.successCount,
      lastFailureTime: this.lastFailureTime,
    };
  }
}