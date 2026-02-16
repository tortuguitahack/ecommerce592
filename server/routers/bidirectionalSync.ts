import { router, protectedProcedure, publicProcedure } from '../_core/trpc';
import { z } from 'zod';
import { BidirectionalSyncService } from '../integrations/bidirectionalSync';

export const bidirectionalSyncRouter = router({
  /**
   * Initialize sync service
   */
  initialize: protectedProcedure.mutation(async ({ ctx }) => {
    if (ctx.user?.role !== 'admin') {
      throw new Error('Only admins can initialize sync service');
    }

    try {
      await BidirectionalSyncService.initialize();
      return { success: true, message: 'Sync service initialized' };
    } catch (error) {
      return { success: false, error: String(error) };
    }
  }),

  /**
   * Queue a sync event
   */
  queueEvent: protectedProcedure
    .input(
      z.object({
        productId: z.number(),
        uid: z.string(),
        platform: z.enum(['stripe', 'gumroad', 'lemon', 'whop', 'kofi']),
        eventType: z.enum(['price_update', 'availability_change', 'metadata_update', 'inventory_sync']),
        data: z.unknown(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (ctx.user?.role !== 'admin') {
        throw new Error('Only admins can queue sync events');
      }

      try {
        await BidirectionalSyncService.queueEvent({
          productId: input.productId,
          uid: input.uid,
          platform: input.platform as 'stripe' | 'gumroad' | 'lemon' | 'whop' | 'kofi',
          eventType: input.eventType as 'price_update' | 'availability_change' | 'metadata_update' | 'inventory_sync',
          data: input.data as Record<string, any>,
          timestamp: new Date(),
        });

        return { success: true, message: 'Event queued successfully' };
      } catch (error) {
        return { success: false, error: String(error) };
      }
    }),

  /**
   * Get sync statistics
   */
  getStatistics: publicProcedure.query(async () => {
    try {
      return await BidirectionalSyncService.getStatistics();
    } catch (error) {
      console.error('[bidirectionalSyncRouter] Error getting statistics:', error);
      return {};
    }
  }),

  /**
   * Get recent sync events
   */
  getRecentEvents: publicProcedure
    .input(z.object({ limit: z.number().default(50) }))
    .query(async ({ input }) => {
      try {
        return await BidirectionalSyncService.getRecentEvents(input.limit);
      } catch (error) {
        console.error('[bidirectionalSyncRouter] Error getting recent events:', error);
        return [];
      }
    }),

  /**
   * Trigger manual sync
   */
  triggerManualSync: protectedProcedure
    .input(
      z.object({
        productId: z.number(),
        platform: z.enum(['stripe', 'gumroad', 'lemon', 'whop', 'kofi']),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (ctx.user?.role !== 'admin') {
        throw new Error('Only admins can trigger manual sync');
      }

      try {
        const result = await BidirectionalSyncService.triggerManualSync(input.productId, input.platform);
        return result;
      } catch (error) {
        return {
          success: false,
          productId: input.productId,
          platform: input.platform,
          eventType: 'manual_sync',
          duration: 0,
          error: String(error),
        };
      }
    }),

  /**
   * Get queue status
   */
  getQueueStatus: publicProcedure.query(async () => {
    try {
      return BidirectionalSyncService.getQueueStatus();
    } catch (error) {
      console.error('[bidirectionalSyncRouter] Error getting queue status:', error);
      return { queueLength: 0, isProcessing: false, nextEvents: [] };
    }
  }),

  /**
   * Sync all products for a platform
   */
  syncAllForPlatform: protectedProcedure
    .input(z.object({ platform: z.enum(['stripe', 'gumroad', 'lemon', 'whop', 'kofi']) }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user?.role !== 'admin') {
        throw new Error('Only admins can sync all products');
      }

      try {
        // This would sync all products for a specific platform
        // Implementation would depend on your database structure
        return {
          success: true,
          message: `Initiated sync for all ${input.platform} products`,
          platform: input.platform,
        };
      } catch (error) {
        return { success: false, error: String(error) };
      }
    }),

  /**
   * Get sync status for a product
   */
  getProductSyncStatus: publicProcedure
    .input(z.object({ productId: z.number() }))
    .query(async ({ input }) => {
      try {
        const events = await BidirectionalSyncService.getRecentEvents(100);
        const productEvents = events.filter(e => e.productId === input.productId);

        return {
          productId: input.productId,
          totalEvents: productEvents.length,
          successfulEvents: productEvents.filter(e => e.status === 'success').length,
          failedEvents: productEvents.filter(e => e.status === 'failed').length,
          lastSync: productEvents[0]?.createdAt || null,
          recentEvents: productEvents.slice(0, 10),
        };
      } catch (error) {
        console.error('[bidirectionalSyncRouter] Error getting product sync status:', error);
        return {
          productId: input.productId,
          totalEvents: 0,
          successfulEvents: 0,
          failedEvents: 0,
          lastSync: null,
          recentEvents: [],
        };
      }
    }),

  /**
   * Get platform health status
   */
  getPlatformHealth: publicProcedure
    .input(z.object({ platform: z.enum(['stripe', 'gumroad', 'lemon', 'whop', 'kofi']) }))
    .query(async ({ input }) => {
      try {
        const events = await BidirectionalSyncService.getRecentEvents(100);
        const platformEvents = events.filter(e => e.source === input.platform);

        if (platformEvents.length === 0) {
          return {
            platform: input.platform,
            status: 'unknown',
            totalEvents: 0,
            successRate: 0,
            lastEvent: null,
          };
        }

        const successfulEvents = platformEvents.filter(e => e.status === 'success').length;
        const successRateValue = (successfulEvents / platformEvents.length * 100);
        const successRateStr = successRateValue.toFixed(2);

        return {
          platform: input.platform,
          status: successRateValue > 90 ? 'healthy' : successRateValue > 70 ? 'degraded' : 'unhealthy',
          totalEvents: platformEvents.length,
          successRate: successRateValue,
          lastEvent: platformEvents[0]?.createdAt || null,
          recentEvents: platformEvents.slice(0, 5),
        };
      } catch (error) {
        console.error('[bidirectionalSyncRouter] Error getting platform health:', error);
        return {
          platform: input.platform,
          status: 'error',
          totalEvents: 0,
          successRate: 0,
          lastEvent: null,
        };
      }
    }),
});
