import { router, publicProcedure, protectedProcedure } from '../_core/trpc';
import { z } from 'zod';
import { getDb } from '../db';
import { yinAITechYangProducts } from '../../drizzle/schema';
import { eq, desc, sql } from 'drizzle-orm';

export interface LeaderboardProduct {
  rank: number;
  productId: string;
  title: string;
  multiplier: number;
  purchaseCount: number;
  visibilityScore: number;
  estimatedMonthlyRevenue: number;
  growthTrend: 'accelerating' | 'stable' | 'declining';
  badges: string[];
  category: string;
  level: string;
}

export interface BadgeInfo {
  name: string;
  icon: string;
  description: string;
  color: string;
}

const BADGES: Record<string, BadgeInfo> = {
  trending: {
    name: 'Trending',
    icon: '🔥',
    description: 'Accelerating growth trend',
    color: 'text-red-500',
  },
  hot: {
    name: 'Hot',
    icon: '🌟',
    description: 'Over 50x multiplier',
    color: 'text-yellow-500',
  },
  elite: {
    name: 'Elite',
    icon: '👑',
    description: 'Over 100x multiplier',
    color: 'text-purple-500',
  },
  rising_star: {
    name: 'Rising Star',
    icon: '⭐',
    description: 'Rapid growth in last 7 days',
    color: 'text-blue-500',
  },
  top_earner: {
    name: 'Top Earner',
    icon: '💰',
    description: 'Highest monthly revenue',
    color: 'text-green-500',
  },
  viral: {
    name: 'Viral',
    icon: '📈',
    description: 'Over 1000 purchases',
    color: 'text-pink-500',
  },
  legendary: {
    name: 'Legendary',
    icon: '⚡',
    description: 'Over 100 purchases and 10x multiplier',
    color: 'text-indigo-500',
  },
  newcomer: {
    name: 'Newcomer',
    icon: '🚀',
    description: 'Recently added product',
    color: 'text-cyan-500',
  },
};

export const leaderboardRouter = router({
  /**
   * Get top 100 products by multiplier
   */
  getTop100: publicProcedure
    .input(
      z.object({
        limit: z.number().int().positive().max(100).default(100),
        offset: z.number().int().nonnegative().default(0),
        sortBy: z.enum(['multiplier', 'purchases', 'revenue', 'trend']).default('multiplier'),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { products: [], total: 0 };

      try {
        let baseQuery = db
          .select()
          .from(yinAITechYangProducts)
          .where(sql`${yinAITechYangProducts.multiplier} IS NOT NULL`);

        // Sort based on input
        let query: any;
        switch (input.sortBy) {
          case 'purchases':
            query = baseQuery.orderBy(desc(yinAITechYangProducts.purchaseCount));
            break;
          case 'revenue':
            query = baseQuery.orderBy(
              desc(
                sql`${yinAITechYangProducts.multiplier} * ${yinAITechYangProducts.purchaseCount}`
              )
            );
            break;
          case 'trend':
            // Sort by multiplier (trending products have higher multipliers)
            query = baseQuery.orderBy(desc(yinAITechYangProducts.multiplier));
            break;
          case 'multiplier':
          default:
            query = baseQuery.orderBy(desc(yinAITechYangProducts.multiplier));
        }

        const products = await query.limit(input.limit).offset(input.offset);

        // Get total count
        const countResult = await db
          .select({ count: sql<number>`COUNT(*)` })
          .from(yinAITechYangProducts);

        const total = countResult[0]?.count || 0;

        // Transform products to leaderboard format
        const leaderboardProducts: LeaderboardProduct[] = products.map((p: any, index: number) => {
          const multiplierVal = typeof p.multiplier === 'string' ? parseFloat(p.multiplier) : (p.multiplier as number) || 1.0;
          const visibilityBoostVal = typeof p.visibilityBoost === 'string' ? parseFloat(p.visibilityBoost) : (p.visibilityBoost as number) || 0;
          const purchaseCount = p.purchaseCount || 0;

          // Determine growth trend
          let growthTrend: 'accelerating' | 'stable' | 'declining' = 'stable';
          if (purchaseCount > 10 && multiplierVal > 5) {
            growthTrend = 'accelerating';
          } else if (purchaseCount < 3) {
            growthTrend = 'declining';
          }

          // Calculate estimated monthly revenue
          const basePrice = 9.99;
          const conversionRate = 0.02;
          const monthlyViews = 1000;
          const visibilityMultiplier = 1 + visibilityBoostVal / 100;
          const estimatedMonthlyRevenue = basePrice * multiplierVal * visibilityMultiplier * conversionRate * monthlyViews;

          // Determine badges
          const badges: string[] = [];

          if (growthTrend === 'accelerating') {
            badges.push('trending');
          }

          if (multiplierVal >= 50 && multiplierVal < 100) {
            badges.push('hot');
          }

          if (multiplierVal >= 100) {
            badges.push('elite');
          }

          if (purchaseCount > 1000) {
            badges.push('viral');
          }

          if (purchaseCount >= 100 && multiplierVal >= 10) {
            badges.push('legendary');
          }

          // Top earner (highest revenue in top 10)
          if (index < 10 && estimatedMonthlyRevenue > 5000) {
            badges.push('top_earner');
          }

          // Rising star (high multiplier with few purchases)
          if (multiplierVal > 5 && purchaseCount < 20) {
            badges.push('rising_star');
          }

          // Newcomer (recently added)
          const daysSinceCreation = Math.floor(
            (new Date().getTime() - (p.createdAt?.getTime() || 0)) / (1000 * 60 * 60 * 24)
          );
          if (daysSinceCreation < 7) {
            badges.push('newcomer');
          }

          return {
            rank: input.offset + index + 1,
            productId: p.uid || '',
            title: p.title || 'Unknown Product',
            multiplier: parseFloat(multiplierVal.toFixed(2)),
            purchaseCount,
            visibilityScore: Math.min(100, multiplierVal * 10),
            estimatedMonthlyRevenue: parseFloat(estimatedMonthlyRevenue.toFixed(2)),
            growthTrend,
            badges,
            category: p.category || 'unknown',
            level: p.level || 'starter',
          };
        });

        return {
          products: leaderboardProducts,
          total,
          hasMore: input.offset + input.limit < total,
        };
      } catch (error) {
        console.error('[Leaderboard] Error fetching top products:', error);
        return { products: [], total: 0, hasMore: false };
      }
    }),

  /**
   * Get leaderboard statistics
   */
  getStatistics: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return {};

    try {
      const stats = await db
        .select({
          totalProducts: sql<number>`COUNT(*)`,
          avgMultiplier: sql<string>`AVG(${yinAITechYangProducts.multiplier})`,
          maxMultiplier: sql<string>`MAX(${yinAITechYangProducts.multiplier})`,
          totalPurchases: sql<number>`SUM(${yinAITechYangProducts.purchaseCount})`,
        })
        .from(yinAITechYangProducts);

      const s = stats[0] || {};
      const avgMult = typeof s.avgMultiplier === 'string' ? parseFloat(s.avgMultiplier) : (s.avgMultiplier as number) || 1.0;
      const maxMult = typeof s.maxMultiplier === 'string' ? parseFloat(s.maxMultiplier) : (s.maxMultiplier as number) || 1.0;

      return {
        totalProducts: s.totalProducts || 0,
        averageMultiplier: parseFloat(avgMult.toFixed(2)),
        maxMultiplier: parseFloat(maxMult.toFixed(2)),
        totalPurchases: s.totalPurchases || 0,
      };
    } catch (error) {
      console.error('[Leaderboard] Error getting statistics:', error);
      return {};
    }
  }),

  /**
   * Search products in leaderboard
   */
  search: publicProcedure
    .input(
      z.object({
        query: z.string().min(1).max(100),
        limit: z.number().int().positive().max(50).default(10),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      try {
        const searchPattern = `%${input.query}%`;
        const results = await db
          .select()
          .from(yinAITechYangProducts)
          .where(sql`${yinAITechYangProducts.title} LIKE ${searchPattern}`)
          .orderBy(desc(yinAITechYangProducts.multiplier))
          .limit(input.limit);

        return results.map((p) => ({
          productId: p.uid || '',
          title: p.title || 'Unknown',
          multiplier: typeof p.multiplier === 'string' ? parseFloat(p.multiplier) : (p.multiplier as number) || 1.0,
          category: p.category || 'unknown',
        }));
      } catch (error) {
        console.error('[Leaderboard] Error searching products:', error);
        return [];
      }
    }),

  /**
   * Get badge information
   */
  getBadges: publicProcedure.query(() => {
    return BADGES;
  }),

  /**
   * Get products by category
   */
  getByCategory: publicProcedure
    .input(
      z.object({
        category: z.string().min(1),
        limit: z.number().int().positive().max(50).default(10),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      try {
        const results = await db
          .select()
          .from(yinAITechYangProducts)
          .where(eq(yinAITechYangProducts.category, input.category))
          .orderBy(desc(yinAITechYangProducts.multiplier))
          .limit(input.limit);

        return results.map((p) => ({
          productId: p.uid || '',
          title: p.title || 'Unknown',
          multiplier: typeof p.multiplier === 'string' ? parseFloat(p.multiplier) : (p.multiplier as number) || 1.0,
          purchaseCount: p.purchaseCount || 0,
          category: p.category || 'unknown',
        }));
      } catch (error) {
        console.error('[Leaderboard] Error getting category products:', error);
        return [];
      }
    }),

  /**
   * Get products by level
   */
  getByLevel: publicProcedure
    .input(
      z.object({
        level: z.enum(['starter', 'ready', 'advanced', 'expert']),
        limit: z.number().int().positive().max(50).default(10),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      try {
        const results = await db
          .select()
          .from(yinAITechYangProducts)
          .where(eq(yinAITechYangProducts.level, input.level))
          .orderBy(desc(yinAITechYangProducts.multiplier))
          .limit(input.limit);

        return results.map((p) => ({
          productId: p.uid || '',
          title: p.title || 'Unknown',
          multiplier: typeof p.multiplier === 'string' ? parseFloat(p.multiplier) : (p.multiplier as number) || 1.0,
          purchaseCount: p.purchaseCount || 0,
          level: p.level || 'starter',
        }));
      } catch (error) {
        console.error('[Leaderboard] Error getting level products:', error);
        return [];
      }
    }),

  /**
   * Get trending products (accelerating growth)
   */
  getTrending: publicProcedure
    .input(z.object({ limit: z.number().int().positive().max(50).default(20) }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      try {
        // Trending = high multiplier with moderate purchases
        const results = await db
          .select()
          .from(yinAITechYangProducts)
          .where(
            sql`${yinAITechYangProducts.multiplier} > 5 AND ${yinAITechYangProducts.purchaseCount} > 10`
          )
          .orderBy(desc(yinAITechYangProducts.multiplier))
          .limit(input.limit);

        return results.map((p) => ({
          productId: p.uid || '',
          title: p.title || 'Unknown',
          multiplier: typeof p.multiplier === 'string' ? parseFloat(p.multiplier) : (p.multiplier as number) || 1.0,
          purchaseCount: p.purchaseCount || 0,
          trend: 'accelerating',
        }));
      } catch (error) {
        console.error('[Leaderboard] Error getting trending products:', error);
        return [];
      }
    }),
});
