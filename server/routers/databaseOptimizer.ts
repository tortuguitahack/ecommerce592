import { router, protectedProcedure, publicProcedure } from '../_core/trpc';
import { DatabaseOptimizer } from '../integrations/databaseOptimizer';
import { z } from 'zod';

export const databaseOptimizerRouter = router({
  /**
   * Initialize database optimizer
   */
  initialize: protectedProcedure.mutation(async ({ ctx }) => {
    if (ctx.user?.role !== 'admin') {
      throw new Error('Only admins can initialize database optimizer');
    }

    try {
      await DatabaseOptimizer.initialize();
      return { success: true, message: 'Database optimizer initialized' };
    } catch (error) {
      return { success: false, error: String(error) };
    }
  }),

  /**
   * Get database statistics
   */
  getStatistics: publicProcedure.query(async () => {
    try {
      return await DatabaseOptimizer.getStatistics();
    } catch (error) {
      console.error('[databaseOptimizerRouter] Error getting statistics:', error);
      return {};
    }
  }),

  /**
   * Get cache statistics
   */
  getCacheStatistics: publicProcedure.query(async () => {
    try {
      return DatabaseOptimizer.getCacheStatistics();
    } catch (error) {
      console.error('[databaseOptimizerRouter] Error getting cache statistics:', error);
      return {};
    }
  }),

  /**
   * Clear cache
   */
  clearCache: protectedProcedure.mutation(async ({ ctx }) => {
    if (ctx.user?.role !== 'admin') {
      throw new Error('Only admins can clear cache');
    }

    try {
      DatabaseOptimizer.clearCache();
      return { success: true, message: 'Cache cleared' };
    } catch (error) {
      return { success: false, error: String(error) };
    }
  }),

  /**
   * Invalidate cache entry
   */
  invalidateCache: protectedProcedure
    .input(z.object({ key: z.string() }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user?.role !== 'admin') {
        throw new Error('Only admins can invalidate cache');
      }

      try {
        DatabaseOptimizer.invalidateCache(input.key);
        return { success: true, message: `Cache invalidated: ${input.key}` };
      } catch (error) {
        return { success: false, error: String(error) };
      }
    }),

  /**
   * Invalidate cache by pattern
   */
  invalidateCachePattern: protectedProcedure
    .input(z.object({ pattern: z.string() }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user?.role !== 'admin') {
        throw new Error('Only admins can invalidate cache');
      }

      try {
        DatabaseOptimizer.invalidateCachePattern(input.pattern);
        return { success: true, message: `Cache invalidated by pattern: ${input.pattern}` };
      } catch (error) {
        return { success: false, error: String(error) };
      }
    }),

  /**
   * Rebuild indexes
   */
  rebuildIndexes: protectedProcedure.mutation(async ({ ctx }) => {
    if (ctx.user?.role !== 'admin') {
      throw new Error('Only admins can rebuild indexes');
    }

    try {
      await DatabaseOptimizer.rebuildIndexes();
      return { success: true, message: 'Indexes rebuilt' };
    } catch (error) {
      return { success: false, error: String(error) };
    }
  }),

  /**
   * Vacuum database
   */
  vacuum: protectedProcedure.mutation(async ({ ctx }) => {
    if (ctx.user?.role !== 'admin') {
      throw new Error('Only admins can vacuum database');
    }

    try {
      await DatabaseOptimizer.vacuum();
      return { success: true, message: 'Database maintenance completed' };
    } catch (error) {
      return { success: false, error: String(error) };
    }
  }),

  /**
   * Get health status
   */
  getHealthStatus: publicProcedure.query(async () => {
    try {
      const stats = await DatabaseOptimizer.getStatistics();
      const cacheStats = DatabaseOptimizer.getCacheStatistics();

      return {
        status: 'healthy',
        timestamp: new Date(),
        database: stats,
        cache: cacheStats,
        uptime: process.uptime(),
      };
    } catch (error) {
      return {
        status: 'error',
        timestamp: new Date(),
        error: String(error),
      };
    }
  }),
});
