import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BidirectionalSyncService, SyncPayload } from '../bidirectionalSync';

describe('BidirectionalSyncService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('initialize', () => {
    it('should initialize the sync service', async () => {
      const consoleSpy = vi.spyOn(console, 'log');
      await BidirectionalSyncService.initialize();
      expect(consoleSpy).toHaveBeenCalledWith('[BidirectionalSync] Service initialized');
    });
  });

  describe('queueEvent', () => {
    it('should queue a sync event', async () => {
      const payload: SyncPayload = {
        productId: 1,
        uid: 'test-uid',
        platform: 'stripe',
        eventType: 'price_update',
        data: { price: 99.99 },
        timestamp: new Date(),
      };

      const consoleSpy = vi.spyOn(console, 'log');
      await BidirectionalSyncService.queueEvent(payload);

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Event queued: stripe/price_update for product 1')
      );
    });

    it('should queue multiple events', async () => {
      const payloads: SyncPayload[] = [
        {
          productId: 1,
          uid: 'uid-1',
          platform: 'stripe',
          eventType: 'price_update',
          data: { price: 99.99 },
          timestamp: new Date(),
        },
        {
          productId: 2,
          uid: 'uid-2',
          platform: 'gumroad',
          eventType: 'availability_change',
          data: { available: true },
          timestamp: new Date(),
        },
      ];

      for (const payload of payloads) {
        await BidirectionalSyncService.queueEvent(payload);
      }

      const status = BidirectionalSyncService.getQueueStatus();
      expect(status.queueLength).toBe(2);
    });
  });

  describe('getQueueStatus', () => {
    it('should return queue status', () => {
      const status = BidirectionalSyncService.getQueueStatus();

      expect(status).toHaveProperty('queueLength');
      expect(status).toHaveProperty('isProcessing');
      expect(status).toHaveProperty('nextEvents');
      expect(Array.isArray(status.nextEvents)).toBe(true);
    });

    it('should show empty queue initially', () => {
      const status = BidirectionalSyncService.getQueueStatus();
      expect(status.queueLength).toBe(0);
    });
  });

  describe('getStatistics', () => {
    it('should return sync statistics', async () => {
      const stats = await BidirectionalSyncService.getStatistics();

      expect(stats).toHaveProperty('total');
      expect(stats).toHaveProperty('successful');
      expect(stats).toHaveProperty('failed');
      expect(stats).toHaveProperty('successRate');
      expect(stats).toHaveProperty('queueLength');
      expect(stats).toHaveProperty('eventsByPlatform');
      expect(stats).toHaveProperty('eventsByType');
      expect(stats).toHaveProperty('averageDuration');
    });
  });

  describe('triggerManualSync', () => {
    it('should trigger manual sync for a product', async () => {
      const result = await BidirectionalSyncService.triggerManualSync(1, 'stripe');

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('productId', 1);
      expect(result).toHaveProperty('platform', 'stripe');
      expect(result).toHaveProperty('eventType', 'manual_sync');
    });

    it('should handle all platforms', async () => {
      const platforms: Array<'stripe' | 'gumroad' | 'lemon' | 'whop' | 'kofi'> = [
        'stripe',
        'gumroad',
        'lemon',
        'whop',
        'kofi',
      ];

      for (const platform of platforms) {
        const result = await BidirectionalSyncService.triggerManualSync(1, platform);
        expect(result.platform).toBe(platform);
      }
    });
  });

  describe('getRecentEvents', () => {
    it('should return recent sync events', async () => {
      const events = await BidirectionalSyncService.getRecentEvents(10);
      expect(Array.isArray(events)).toBe(true);
    });

    it('should respect limit parameter', async () => {
      const events = await BidirectionalSyncService.getRecentEvents(5);
      expect(events.length).toBeLessThanOrEqual(5);
    });
  });

  describe('Platform-specific sync', () => {
    it('should handle Stripe sync payload', async () => {
      const payload: SyncPayload = {
        productId: 1,
        uid: 'stripe-uid',
        platform: 'stripe',
        eventType: 'price_update',
        data: { price: 99.99, currency: 'USD' },
        timestamp: new Date(),
      };

      await BidirectionalSyncService.queueEvent(payload);
      const status = BidirectionalSyncService.getQueueStatus();
      expect(status.queueLength).toBeGreaterThan(0);
    });

    it('should handle Gumroad sync payload', async () => {
      const payload: SyncPayload = {
        productId: 2,
        uid: 'gumroad-uid',
        platform: 'gumroad',
        eventType: 'metadata_update',
        data: { title: 'New Title', description: 'New Description' },
        timestamp: new Date(),
      };

      await BidirectionalSyncService.queueEvent(payload);
      const status = BidirectionalSyncService.getQueueStatus();
      expect(status.queueLength).toBeGreaterThan(0);
    });

    it('should handle Lemon Squeezy sync payload', async () => {
      const payload: SyncPayload = {
        productId: 3,
        uid: 'lemon-uid',
        platform: 'lemon',
        eventType: 'inventory_sync',
        data: { stock: 100 },
        timestamp: new Date(),
      };

      await BidirectionalSyncService.queueEvent(payload);
      const status = BidirectionalSyncService.getQueueStatus();
      expect(status.queueLength).toBeGreaterThan(0);
    });

    it('should handle Whop sync payload', async () => {
      const payload: SyncPayload = {
        productId: 4,
        uid: 'whop-uid',
        platform: 'whop',
        eventType: 'availability_change',
        data: { available: true },
        timestamp: new Date(),
      };

      await BidirectionalSyncService.queueEvent(payload);
      const status = BidirectionalSyncService.getQueueStatus();
      expect(status.queueLength).toBeGreaterThan(0);
    });

    it('should handle Ko-fi sync payload', async () => {
      const payload: SyncPayload = {
        productId: 5,
        uid: 'kofi-uid',
        platform: 'kofi',
        eventType: 'price_update',
        data: { price: 49.99 },
        timestamp: new Date(),
      };

      await BidirectionalSyncService.queueEvent(payload);
      const status = BidirectionalSyncService.getQueueStatus();
      expect(status.queueLength).toBeGreaterThan(0);
    });
  });

  describe('Event types', () => {
    it('should handle price_update events', async () => {
      const payload: SyncPayload = {
        productId: 1,
        uid: 'test-uid',
        platform: 'stripe',
        eventType: 'price_update',
        data: { price: 199.99 },
        timestamp: new Date(),
      };

      await BidirectionalSyncService.queueEvent(payload);
      const status = BidirectionalSyncService.getQueueStatus();
      expect(status.nextEvents[0]?.eventType).toBe('price_update');
    });

    it('should handle availability_change events', async () => {
      const payload: SyncPayload = {
        productId: 1,
        uid: 'test-uid',
        platform: 'gumroad',
        eventType: 'availability_change',
        data: { available: false },
        timestamp: new Date(),
      };

      await BidirectionalSyncService.queueEvent(payload);
      const status = BidirectionalSyncService.getQueueStatus();
      expect(status.nextEvents[0]?.eventType).toBe('availability_change');
    });

    it('should handle metadata_update events', async () => {
      const payload: SyncPayload = {
        productId: 1,
        uid: 'test-uid',
        platform: 'lemon',
        eventType: 'metadata_update',
        data: { title: 'Updated Title' },
        timestamp: new Date(),
      };

      await BidirectionalSyncService.queueEvent(payload);
      const status = BidirectionalSyncService.getQueueStatus();
      expect(status.nextEvents[0]?.eventType).toBe('metadata_update');
    });

    it('should handle inventory_sync events', async () => {
      const payload: SyncPayload = {
        productId: 1,
        uid: 'test-uid',
        platform: 'whop',
        eventType: 'inventory_sync',
        data: { stock: 50 },
        timestamp: new Date(),
      };

      await BidirectionalSyncService.queueEvent(payload);
      const status = BidirectionalSyncService.getQueueStatus();
      expect(status.nextEvents[0]?.eventType).toBe('inventory_sync');
    });
  });
});
