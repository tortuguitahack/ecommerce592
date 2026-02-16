import { getDb } from '../db';
import { syncEvents, integrityChecks, yinAITechYangProducts } from '../../drizzle/schema';
import { eq, desc, and, gte } from 'drizzle-orm';

export interface SyncPayload {
  productId: number;
  uid: string;
  platform: 'stripe' | 'gumroad' | 'lemon' | 'whop' | 'kofi';
  eventType: 'price_update' | 'availability_change' | 'metadata_update' | 'inventory_sync';
  data: Record<string, any>;
  timestamp: Date;
}

export interface SyncResult {
  success: boolean;
  productId: number;
  platform: string;
  eventType: string;
  duration: number;
  error?: string;
  retryCount?: number;
}

export class BidirectionalSyncService {
  private static readonly MAX_RETRIES = 3;
  private static readonly RETRY_DELAY = 5000; // 5 seconds
  private static syncQueue: SyncPayload[] = [];
  private static isProcessing = false;

  /**
   * Initialize the sync service
   */
  static async initialize(): Promise<void> {
    console.log('[BidirectionalSync] Service initialized');
    this.startQueueProcessor();
  }

  /**
   * Queue a sync event
   */
  static async queueEvent(payload: SyncPayload): Promise<void> {
    this.syncQueue.push(payload);
    console.log(`[BidirectionalSync] Event queued: ${payload.platform}/${payload.eventType} for product ${payload.productId}`);
  }

  /**
   * Start processing the sync queue
   */
  private static startQueueProcessor(): void {
    setInterval(async () => {
      if (this.syncQueue.length > 0 && !this.isProcessing) {
        this.isProcessing = true;
        const payload = this.syncQueue.shift();
        
        if (payload) {
          try {
            await this.processSync(payload);
          } catch (error) {
            console.error('[BidirectionalSync] Error processing sync:', error);
          }
        }
        
        this.isProcessing = false;
      }
    }, 1000);
  }

  /**
   * Process a sync event with retries
   */
  private static async processSync(payload: SyncPayload, retryCount = 0): Promise<SyncResult> {
    const startTime = Date.now();
    const db = await getDb();
    
    if (!db) {
      return {
        success: false,
        productId: payload.productId,
        platform: payload.platform,
        eventType: payload.eventType,
        duration: 0,
        error: 'Database unavailable',
        retryCount,
      };
    }

    try {
      // Get product
      const product = await db
        .select()
        .from(yinAITechYangProducts)
        .where(eq(yinAITechYangProducts.id, payload.productId))
        .limit(1);

      if (!product[0]) {
        throw new Error(`Product not found: ${payload.productId}`);
      }

      // Process based on platform
      let syncResult: any;
      
      switch (payload.platform) {
        case 'stripe':
          syncResult = await this.syncWithStripe(product[0], payload);
          break;
        case 'gumroad':
          syncResult = await this.syncWithGumroad(product[0], payload);
          break;
        case 'lemon':
          syncResult = await this.syncWithLemon(product[0], payload);
          break;
        case 'whop':
          syncResult = await this.syncWithWhop(product[0], payload);
          break;
        case 'kofi':
          syncResult = await this.syncWithKofi(product[0], payload);
          break;
        default:
          throw new Error(`Unknown platform: ${payload.platform}`);
      }

      // Record sync event
      await db.insert(syncEvents).values({
        productId: payload.productId,
        eventType: payload.eventType,
        status: 'success',
        source: payload.platform,
        duration: Date.now() - startTime,
        details: syncResult,
      });

      console.log(`[BidirectionalSync] ✅ Sync successful: ${payload.platform}/${payload.eventType} for product ${payload.productId}`);

      return {
        success: true,
        productId: payload.productId,
        platform: payload.platform,
        eventType: payload.eventType,
        duration: Date.now() - startTime,
        retryCount,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error(`[BidirectionalSync] ❌ Sync failed: ${errorMessage}`);

      // Record failed sync event
      if (db) {
        await db.insert(syncEvents).values({
          productId: payload.productId,
          eventType: payload.eventType,
          status: 'failed',
          source: payload.platform,
          duration: Date.now() - startTime,
          error: errorMessage,
          details: { error: errorMessage },
        });
      }

      // Retry if not exceeded max retries
      if (retryCount < this.MAX_RETRIES) {
        console.log(`[BidirectionalSync] Retrying... (${retryCount + 1}/${this.MAX_RETRIES})`);
        await new Promise(resolve => setTimeout(resolve, this.RETRY_DELAY));
        return this.processSync(payload, retryCount + 1);
      }

      return {
        success: false,
        productId: payload.productId,
        platform: payload.platform,
        eventType: payload.eventType,
        duration: Date.now() - startTime,
        error: errorMessage,
        retryCount,
      };
    }
  }

  /**
   * Sync with Stripe
   */
  private static async syncWithStripe(product: any, payload: SyncPayload): Promise<any> {
    const stripeLink = product.stripeLink;
    
    if (!stripeLink) {
      throw new Error('No Stripe link available');
    }

    // Extract product ID from Stripe link
    const productId = this.extractStripeProductId(stripeLink);

    // Simulate API call to Stripe
    const result = {
      platform: 'stripe',
      productId,
      eventType: payload.eventType,
      timestamp: new Date(),
      data: payload.data,
    };

    console.log(`[BidirectionalSync] Syncing with Stripe: ${productId}`);

    // In production, call Stripe API here
    // const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    // await stripe.products.update(productId, { metadata: payload.data });

    return result;
  }

  /**
   * Sync with Gumroad
   */
  private static async syncWithGumroad(product: any, payload: SyncPayload): Promise<any> {
    const gumroadLink = product.gumroadLink;
    
    if (!gumroadLink) {
      throw new Error('No Gumroad link available');
    }

    const result = {
      platform: 'gumroad',
      link: gumroadLink,
      eventType: payload.eventType,
      timestamp: new Date(),
      data: payload.data,
    };

    console.log(`[BidirectionalSync] Syncing with Gumroad: ${gumroadLink}`);

    // In production, call Gumroad API here
    // const gumroadResponse = await fetch('https://api.gumroad.com/v2/products/update', {
    //   method: 'POST',
    //   headers: { 'Authorization': `Bearer ${process.env.GUMROAD_API_KEY}` },
    //   body: JSON.stringify({ link: gumroadLink, ...payload.data })
    // });

    return result;
  }

  /**
   * Sync with Lemon Squeezy
   */
  private static async syncWithLemon(product: any, payload: SyncPayload): Promise<any> {
    const lemonLink = product.lemonLink;
    
    if (!lemonLink) {
      throw new Error('No Lemon Squeezy link available');
    }

    const result = {
      platform: 'lemon',
      link: lemonLink,
      eventType: payload.eventType,
      timestamp: new Date(),
      data: payload.data,
    };

    console.log(`[BidirectionalSync] Syncing with Lemon Squeezy: ${lemonLink}`);

    // In production, call Lemon Squeezy API here
    // const lemonResponse = await fetch('https://api.lemonsqueezy.com/v1/products/update', {
    //   method: 'PATCH',
    //   headers: { 'Authorization': `Bearer ${process.env.LEMON_API_KEY}` },
    //   body: JSON.stringify(payload.data)
    // });

    return result;
  }

  /**
   * Sync with Whop
   */
  private static async syncWithWhop(product: any, payload: SyncPayload): Promise<any> {
    const whopLink = product.whopLink;
    
    if (!whopLink) {
      throw new Error('No Whop link available');
    }

    const result = {
      platform: 'whop',
      link: whopLink,
      eventType: payload.eventType,
      timestamp: new Date(),
      data: payload.data,
    };

    console.log(`[BidirectionalSync] Syncing with Whop: ${whopLink}`);

    // In production, call Whop API here
    // const whopResponse = await fetch('https://api.whop.com/v1/products/update', {
    //   method: 'POST',
    //   headers: { 'Authorization': `Bearer ${process.env.WHOP_API_KEY}` },
    //   body: JSON.stringify(payload.data)
    // });

    return result;
  }

  /**
   * Sync with Ko-fi
   */
  private static async syncWithKofi(product: any, payload: SyncPayload): Promise<any> {
    const kofiLink = product.kofiLink;
    
    if (!kofiLink) {
      throw new Error('No Ko-fi link available');
    }

    const result = {
      platform: 'kofi',
      link: kofiLink,
      eventType: payload.eventType,
      timestamp: new Date(),
      data: payload.data,
    };

    console.log(`[BidirectionalSync] Syncing with Ko-fi: ${kofiLink}`);

    // In production, call Ko-fi API here
    // const kofiResponse = await fetch('https://api.ko-fi.com/v1/products/update', {
    //   method: 'POST',
    //   headers: { 'Authorization': `Bearer ${process.env.KOFI_API_KEY}` },
    //   body: JSON.stringify(payload.data)
    // });

    return result;
  }

  /**
   * Get sync statistics
   */
  static async getStatistics(): Promise<any> {
    const db = await getDb();
    if (!db) return {};

    try {
      const totalEvents = await db.select().from(syncEvents);
      const successfulEvents = totalEvents.filter(e => e.status === 'success');
      const failedEvents = totalEvents.filter(e => e.status === 'failed');

      const eventsByPlatform: Record<string, number> = {};
      const eventsByType: Record<string, number> = {};

      totalEvents.forEach(event => {
        eventsByPlatform[event.source] = (eventsByPlatform[event.source] || 0) + 1;
        eventsByType[event.eventType] = (eventsByType[event.eventType] || 0) + 1;
      });

      return {
        total: totalEvents.length,
        successful: successfulEvents.length,
        failed: failedEvents.length,
        successRate: totalEvents.length > 0 ? (successfulEvents.length / totalEvents.length * 100).toFixed(2) + '%' : '0%',
        queueLength: this.syncQueue.length,
        eventsByPlatform,
        eventsByType,
        averageDuration: totalEvents.length > 0 
          ? (totalEvents.reduce((sum, e) => sum + (e.duration || 0), 0) / totalEvents.length).toFixed(2) + 'ms'
          : '0ms',
      };
    } catch (error) {
      console.error('[BidirectionalSync] Error getting statistics:', error);
      return {};
    }
  }

  /**
   * Get recent sync events
   */
  static async getRecentEvents(limit = 50): Promise<any[]> {
    const db = await getDb();
    if (!db) return [];

    try {
      const events = await db
        .select()
        .from(syncEvents)
        .orderBy(desc(syncEvents.createdAt))
        .limit(limit);

      return events;
    } catch (error) {
      console.error('[BidirectionalSync] Error getting recent events:', error);
      return [];
    }
  }

  /**
   * Trigger manual sync for a product
   */
  static async triggerManualSync(productId: number, platform: 'stripe' | 'gumroad' | 'lemon' | 'whop' | 'kofi'): Promise<SyncResult> {
    const db = await getDb();
    if (!db) {
      return {
        success: false,
        productId,
        platform,
        eventType: 'manual_sync',
        duration: 0,
        error: 'Database unavailable',
      };
    }

    try {
      const product = await db
        .select()
        .from(yinAITechYangProducts)
        .where(eq(yinAITechYangProducts.id, productId))
        .limit(1);

      if (!product[0]) {
        return {
          success: false,
          productId,
          platform,
          eventType: 'manual_sync',
          duration: 0,
          error: 'Product not found',
        };
      }

      const payload: SyncPayload = {
        productId,
        uid: product[0].uid,
        platform,
        eventType: 'metadata_update',
        data: {
          title: product[0].title,
          price: product[0].price,
          description: product[0].description,
        },
        timestamp: new Date(),
      };

      await this.queueEvent(payload);

      return {
        success: true,
        productId,
        platform,
        eventType: 'manual_sync',
        duration: 0,
      };
    } catch (error) {
      return {
        success: false,
        productId,
        platform,
        eventType: 'manual_sync',
        duration: 0,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Extract Stripe product ID from link
   */
  private static extractStripeProductId(link: string): string {
    // Extract from Stripe buy link
    const match = link.match(/buy\.stripe\.com\/([a-zA-Z0-9]+)/);
    return match ? match[1] : link;
  }

  /**
   * Get queue status
   */
  static getQueueStatus(): any {
    return {
      queueLength: this.syncQueue.length,
      isProcessing: this.isProcessing,
      nextEvents: this.syncQueue.slice(0, 5).map(e => ({
        productId: e.productId,
        platform: e.platform,
        eventType: e.eventType,
      })),
    };
  }
}
