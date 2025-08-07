import { db } from '../db/client';
import { syncStatus } from '../db/schema';
import { logger } from './logger';

export class HealthCheck {
  private static instance: HealthCheck;
  private metrics: Map<string, any> = new Map();
  private status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
  private lastCheck: number = 0;
  
  private constructor() {}
  
  public static getInstance(): HealthCheck {
    if (!HealthCheck.instance) {
      HealthCheck.instance = new HealthCheck();
    }
    return HealthCheck.instance;
  }
  
  /**
   * Register metrics for a component
   */
  public registerMetrics(component: string, metrics: any): void {
    this.metrics.set(component, metrics);
  }
  
  /**
   * Update the status of the system
   */
  public updateStatus(status: 'healthy' | 'degraded' | 'unhealthy'): void {
    this.status = status;
    this.lastCheck = Date.now();
    logger.info(`Health status updated to ${status}`);
  }
  
  /**
   * Check the health of the system
   */
  public async checkHealth(): Promise<{
    status: string;
    components: Record<string, any>;
    lastCheck: number;
  }> {
    try {
      // Get sync status from database
      const syncStatuses = await db.query.syncStatus.findMany();
      
      // Collect all metrics
      const components: Record<string, any> = {};
      
      // Add registered component metrics
      for (const [component, metrics] of this.metrics.entries()) {
        components[component] = metrics;
      }
      
      // Add sync status metrics
      for (const status of syncStatuses) {
        components[status.component] = {
          lastProcessedSlot: status.lastProcessedSlot,
          lastProcessedTimestamp: status.lastProcessedTimestamp,
          status: status.status,
          updatedAt: status.updatedAt,
        };
      }
      
      // Update last check time
      this.lastCheck = Date.now();
      
      return {
        status: this.status,
        components,
        lastCheck: this.lastCheck,
      };
    } catch (error) {
      logger.error('Error checking health', { error });
      this.status = 'unhealthy';
      return {
        status: this.status,
        components: {},
        lastCheck: this.lastCheck,
      };
    }
  }
}