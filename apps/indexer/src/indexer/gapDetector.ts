import { db } from '../db/client';
import { SyncComponent, syncStatus } from '../db/schema';
import { logger } from '../utils/logger';
import { eq } from 'drizzle-orm';

export class GapDetector {
  private lastProcessedSlot: number = 0;
  private slotHistory: Map<number, boolean> = new Map();
  private historySize: number = 10000; // Keep track of last 10000 slots
  private gapThreshold: number = 50; // Consider a gap if more than 50 slots are missed
  private isInitialized: boolean = false;
  private component: SyncComponent;
  
  constructor(component: SyncComponent = 'account_listener') {
    this.component = component;
  }
  
  /**
   * Initialize the gap detector by loading the last processed slot from the database
   */
  public async initialize(): Promise<void> {
    try {
      // Get the last processed slot from the database
      const lastStatus = await db.query.syncStatus.findFirst({
        where: eq(syncStatus.component, this.component),
      });
      
      if (lastStatus && lastStatus.lastProcessedSlot) {
        this.lastProcessedSlot = Number(lastStatus.lastProcessedSlot);
        logger.info('Gap detector initialized', { 
          component: this.component,
          lastProcessedSlot: this.lastProcessedSlot 
        });
      } else {
        logger.info('No previous slot data found, starting from scratch');
      }
      
      this.isInitialized = true;
    } catch (error) {
      logger.error('Error initializing gap detector', { error });
      throw error;
    }
  }
  
  /**
   * Track a new slot and detect any gaps
   * @param slot The slot number to track
   * @returns An array of missed slots if a gap is detected
   */
  public trackSlot(slot: number): number[] | null {
    if (!this.isInitialized) {
      logger.warn('Gap detector not initialized');
      return null;
    }
    
    // If this is the first slot or a lower slot than we've seen, just record it
    if (this.lastProcessedSlot === 0 || slot <= this.lastProcessedSlot) {
      this.recordSlot(slot);
      return null;
    }
    
    // Check for gaps
    const missedSlots: number[] = [];
    if (slot > this.lastProcessedSlot + 1) {
      // We have a gap
      const gapSize = slot - this.lastProcessedSlot - 1;
      
      if (gapSize > this.gapThreshold) {
        logger.warn('Large slot gap detected', { 
          lastProcessedSlot: this.lastProcessedSlot,
          currentSlot: slot,
          gapSize,
        });
        
        // For large gaps, we don't enumerate all missed slots
        // Just update the last processed slot
        this.lastProcessedSlot = slot;
        this.recordSlot(slot);
        
        // Return a special indicator for large gaps
        return [-1];
      } else {
        // For small gaps, enumerate the missed slots
        for (let i = this.lastProcessedSlot + 1; i < slot; i++) {
          missedSlots.push(i);
        }
        
        logger.info('Slot gap detected', { 
          lastProcessedSlot: this.lastProcessedSlot,
          currentSlot: slot,
          missedSlots,
        });
      }
    }
    
    // Record this slot
    this.recordSlot(slot);
    
    return missedSlots.length > 0 ? missedSlots : null;
  }
  
  /**
   * Record a slot in the history and update the last processed slot
   */
  private recordSlot(slot: number): void {
    // Add to history
    this.slotHistory.set(slot, true);
    
    // Update last processed slot if this is higher
    if (slot > this.lastProcessedSlot) {
      this.lastProcessedSlot = slot;
    }
    
    // Trim history if it gets too large
    if (this.slotHistory.size > this.historySize) {
      const keysToDelete = Array.from(this.slotHistory.keys())
        .sort((a, b) => a - b)
        .slice(0, this.slotHistory.size - this.historySize);
      
      for (const key of keysToDelete) {
        this.slotHistory.delete(key);
      }
    }
  }
  
  /**
   * Save the current state to the database
   */
  public async saveState(): Promise<void> {
    try {
      await db
        .insert(syncStatus)
        .values({
          component: this.component,
          lastProcessedSlot: this.lastProcessedSlot,
          lastProcessedTimestamp: Date.now(),
          status: 'synced',
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: syncStatus.component,
          set: {
            lastProcessedSlot: this.lastProcessedSlot,
            lastProcessedTimestamp: Date.now(),
            status: 'synced',
            updatedAt: new Date(),
          },
        });
      
      logger.debug('Gap detector state saved', { 
        component: this.component,
        lastProcessedSlot: this.lastProcessedSlot 
      });
    } catch (error) {
      logger.error('Error saving gap detector state', { error });
    }
  }
  
  /**
   * Get the last processed slot
   */
  public getLastProcessedSlot(): number {
    return this.lastProcessedSlot;
  }
  
  /**
   * Get gap detection metrics
   */
  public getMetrics(): {
    lastProcessedSlot: number;
    historySize: number;
    isInitialized: boolean;
  } {
    return {
      lastProcessedSlot: this.lastProcessedSlot,
      historySize: this.slotHistory.size,
      isInitialized: this.isInitialized,
    };
  }
}