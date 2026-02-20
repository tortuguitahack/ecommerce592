import { router, protectedProcedure } from '../_core/trpc';
import { z } from 'zod';
import { ExponentialMultiplier } from '../integrations/exponentialMultiplier';

export const exponentialMultiplierRouter = router({
  /**
   * Process a purchase and update product multiplier
   */
  processPurchase: protectedProcedure
    .input(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().positive().default(1),
      })
    )
    .mutation(async ({ input }) => {
      const result = await ExponentialMultiplier.processPurchase(input.productId, input.quantity);
      if (!result) {
        throw new Error('Failed to process purchase');
      }
      return result;
    }),

  /**
   * Get product performance metrics
   */
  getProductPerformance: protectedProcedure
    .input(z.object({ productId: z.string().min(1) }))
    .query(async ({ input }) => {
      const performance = await ExponentialMultiplier.getProductPerformance(input.productId);
      if (!performance) {
        throw new Error('Product not found');
      }
      return performance;
    }),

  /**
   * Get top performing products
   */
  getTopProducts: protectedProcedure
    .input(z.object({ limit: z.number().int().positive().default(10) }))
    .query(async ({ input }) => {
      return await ExponentialMultiplier.getTopProducts(input.limit);
    }),

  /**
   * Get multiplier statistics
   */
  getStatistics: protectedProcedure.query(async () => {
    return await ExponentialMultiplier.getMultiplierStatistics();
  }),

  /**
   * Simulate purchase impact
   */
  simulatePurchaseImpact: protectedProcedure
    .input(
      z.object({
        currentPurchaseCount: z.number().int().nonnegative(),
        purchasesToAdd: z.number().int().positive(),
      })
    )
    .query(({ input }) => {
      return ExponentialMultiplier.simulatePurchaseImpact(
        input.currentPurchaseCount,
        input.purchasesToAdd
      );
    }),

  /**
   * Get growth potential for a product
   */
  getGrowthPotential: protectedProcedure
    .input(z.object({ currentMultiplier: z.number().positive() }))
    .query(({ input }) => {
      return ExponentialMultiplier.getGrowthPotential(input.currentMultiplier);
    }),

  /**
   * Reset multiplier for a product
   */
  resetMultiplier: protectedProcedure
    .input(z.object({ productId: z.string().min(1) }))
    .mutation(async ({ input }) => {
      const success = await ExponentialMultiplier.resetMultiplier(input.productId);
      if (!success) {
        throw new Error('Failed to reset multiplier');
      }
      return { success: true, message: 'Multiplier reset successfully' };
    }),

  /**
   * Calculate multiplier for a given purchase count
   */
  calculateMultiplier: protectedProcedure
    .input(z.object({ purchaseCount: z.number().int().nonnegative() }))
    .query(({ input }) => {
      const multiplier = ExponentialMultiplier.calculateMultiplier(input.purchaseCount);
      const visibilityBoost = ExponentialMultiplier.calculateVisibilityBoost(multiplier);
      return {
        purchaseCount: input.purchaseCount,
        multiplier: parseFloat(multiplier.toFixed(4)),
        visibilityBoost: parseFloat(visibilityBoost.toFixed(2)),
      };
    }),

  /**
   * Project multiplier after additional purchases
   */
  projectMultiplier: protectedProcedure
    .input(
      z.object({
        currentPurchaseCount: z.number().int().nonnegative(),
        additionalPurchases: z.number().int().positive(),
      })
    )
    .query(({ input }) => {
      const projectedMultiplier = ExponentialMultiplier.projectMultiplier(
        input.currentPurchaseCount,
        input.additionalPurchases
      );
      return {
        currentPurchaseCount: input.currentPurchaseCount,
        additionalPurchases: input.additionalPurchases,
        projectedMultiplier: parseFloat(projectedMultiplier.toFixed(4)),
        totalPurchases: input.currentPurchaseCount + input.additionalPurchases,
      };
    }),
});
