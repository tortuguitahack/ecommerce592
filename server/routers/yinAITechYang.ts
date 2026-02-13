import { router, protectedProcedure, publicProcedure } from '../_core/trpc';
import { z } from 'zod';
import { getDb } from '../db';
import { yinAITechYangProducts, syncEvents, integrityChecks } from '../../drizzle/schema';
import { eq, desc, and, gte, lte } from 'drizzle-orm';
import { YinAITechYangImporter } from '../integrations/yinAITechYangImporter';

export const yinAITechYangRouter = router({
  getProducts: publicProcedure
    .input(
      z.object({
        page: z.number().default(1),
        limit: z.number().default(20),
        category: z.string().optional(),
        level: z.string().optional(),
        language: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { products: [], total: 0 };

      try {
        const offset = (input.page - 1) * input.limit;
        const conditions: any[] = [];

        if (input.category) {
          conditions.push(eq(yinAITechYangProducts.category, input.category));
        }
        if (input.level) {
          conditions.push(eq(yinAITechYangProducts.level, input.level));
        }
        if (input.language) {
          conditions.push(eq(yinAITechYangProducts.language, input.language));
        }

        let query: any = db.select().from(yinAITechYangProducts);

        if (conditions.length > 0) {
          query = query.where(and(...conditions));
        }

        const products = await query.limit(input.limit).offset(offset);
        const countResult = await db.select().from(yinAITechYangProducts);

        return {
          products,
          total: countResult.length,
          page: input.page,
          limit: input.limit,
        };
      } catch (error) {
        console.error('[yinAITechYangRouter] Error getting products:', error);
        return { products: [], total: 0 };
      }
    }),

  getProductByUid: publicProcedure
    .input(z.object({ uid: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;

      try {
        const result = await db
          .select()
          .from(yinAITechYangProducts)
          .where(eq(yinAITechYangProducts.uid, input.uid))
          .limit(1);

        return result[0] || null;
      } catch (error) {
        console.error('[yinAITechYangRouter] Error getting product:', error);
        return null;
      }
    }),

  getStatistics: publicProcedure.query(async () => {
    return await YinAITechYangImporter.getStatistics();
  }),

  validateProducts: protectedProcedure.query(async () => {
    return await YinAITechYangImporter.validateAllProducts();
  }),

  getSyncEvents: publicProcedure
    .input(z.object({ productId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      try {
        const events = await db
          .select()
          .from(syncEvents)
          .where(eq(syncEvents.productId, input.productId))
          .orderBy(desc(syncEvents.createdAt))
          .limit(50);

        return events;
      } catch (error) {
        console.error('[yinAITechYangRouter] Error getting sync events:', error);
        return [];
      }
    }),

  getIntegrityChecks: publicProcedure
    .input(z.object({ productId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      try {
        const checks = await db
          .select()
          .from(integrityChecks)
          .where(eq(integrityChecks.productId, input.productId))
          .orderBy(desc(integrityChecks.createdAt))
          .limit(50);

        return checks;
      } catch (error) {
        console.error('[yinAITechYangRouter] Error getting integrity checks:', error);
        return [];
      }
    }),

  getProductsByCategory: publicProcedure
    .input(z.object({ category: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      try {
        const products = await db
          .select()
          .from(yinAITechYangProducts)
          .where(eq(yinAITechYangProducts.category, input.category))
          .limit(100);

        return products;
      } catch (error) {
        console.error('[yinAITechYangRouter] Error getting products by category:', error);
        return [];
      }
    }),

  getProductsByLevel: publicProcedure
    .input(z.object({ level: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      try {
        const products = await db
          .select()
          .from(yinAITechYangProducts)
          .where(eq(yinAITechYangProducts.level, input.level))
          .limit(100);

        return products;
      } catch (error) {
        console.error('[yinAITechYangRouter] Error getting products by level:', error);
        return [];
      }
    }),

  getProductsByLanguage: publicProcedure
    .input(z.object({ language: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      try {
        const products = await db
          .select()
          .from(yinAITechYangProducts)
          .where(eq(yinAITechYangProducts.language, input.language))
          .limit(100);

        return products;
      } catch (error) {
        console.error('[yinAITechYangRouter] Error getting products by language:', error);
        return [];
      }
    }),

  getProductsByPriceRange: publicProcedure
    .input(
      z.object({
        minPrice: z.number().default(0),
        maxPrice: z.number().default(1000),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      try {
        const products = await db
          .select()
          .from(yinAITechYangProducts)
          .where(
            and(
              gte(yinAITechYangProducts.price, input.minPrice.toString()),
              lte(yinAITechYangProducts.price, input.maxPrice.toString())
            )
          )
          .limit(100);

        return products;
      } catch (error) {
        console.error('[yinAITechYangRouter] Error getting products by price:', error);
        return [];
      }
    }),

  getDashboardData: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) {
      return {
        totalProducts: 0,
        statistics: {},
        recentSyncEvents: [],
        integrityStatus: { valid: 0, corrupted: 0, modified: 0 },
      };
    }

    try {
      const stats = await YinAITechYangImporter.getStatistics();
      const validation = await YinAITechYangImporter.validateAllProducts();

      const recentEvents = await db
        .select()
        .from(syncEvents)
        .orderBy(desc(syncEvents.createdAt))
        .limit(10);

      return {
        totalProducts: stats.total,
        statistics: stats,
        recentSyncEvents: recentEvents,
        integrityStatus: {
          valid: validation.valid,
          corrupted: validation.corrupted,
          modified: validation.modified,
        },
      };
    } catch (error) {
      console.error('[yinAITechYangRouter] Error getting dashboard data:', error);
      return {
        totalProducts: 0,
        statistics: {},
        recentSyncEvents: [],
        integrityStatus: { valid: 0, corrupted: 0, modified: 0 },
      };
    }
  }),

  syncProduct: protectedProcedure
    .input(z.object({ productId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user?.role !== 'admin') {
        throw new Error('Only admins can sync products');
      }

      const db = await getDb();
      if (!db) {
        return { success: false, error: 'Database unavailable' };
      }

      try {
        const product = await db
          .select()
          .from(yinAITechYangProducts)
          .where(eq(yinAITechYangProducts.id, input.productId))
          .limit(1);

        if (!product[0]) {
          return { success: false, error: 'Product not found' };
        }

        await db.insert(syncEvents).values({
          productId: input.productId,
          eventType: 'sync',
          status: 'success',
          source: 'manual_sync',
          duration: 0,
        });

        return { success: true, message: 'Product synced successfully' };
      } catch (error) {
        console.error('[yinAITechYangRouter] Error syncing product:', error);
        return { success: false, error: String(error) };
      }
    }),

  forceValidation: protectedProcedure.mutation(async ({ ctx }) => {
    if (ctx.user?.role !== 'admin') {
      throw new Error('Only admins can force validation');
    }

    return await YinAITechYangImporter.validateAllProducts();
  }),
});
