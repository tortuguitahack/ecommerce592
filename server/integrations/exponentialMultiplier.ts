import { getDb } from '../db';
import { yinAITechYangProducts } from '../../drizzle/schema';
import { eq, sql } from 'drizzle-orm';

export interface ExponentialBoost {
  productId: string;
  currentMultiplier: number;
  nextMultiplier: number;
  purchaseCount: number;
  visibilityBoost: number;
  estimatedRevenueIncrease: number;
  lastUpdated: Date;
}

export interface ProductPerformance {
  productId: string;
  title: string;
  totalPurchases: number;
  currentMultiplier: number;
  visibilityScore: number;
  estimatedMonthlyRevenue: number;
  growthTrend: 'accelerating' | 'stable' | 'declining';
}

export class ExponentialMultiplier {
  // Base configuration
  private static readonly BASE_MULTIPLIER = 1.0;
  private static readonly EXPONENTIAL_FACTOR = 1.15; // 15% increase per purchase
  private static readonly MAX_MULTIPLIER = 100.0; // Cap at 100x
  private static readonly VISIBILITY_BOOST_RATE = 0.25; // 25% visibility boost per multiplier level
  private static readonly BASE_PRICE = 9.99;

  /**
   * Calculate exponential multiplier based on purchase count
   * Formula: multiplier = base * (factor ^ purchaseCount)
   */
  static calculateMultiplier(purchaseCount: number): number {
    if (purchaseCount === 0) return this.BASE_MULTIPLIER;

    const multiplier = this.BASE_MULTIPLIER * Math.pow(this.EXPONENTIAL_FACTOR, purchaseCount);
    return Math.min(multiplier, this.MAX_MULTIPLIER);
  }

  /**
   * Calculate visibility boost percentage
   * Each multiplier level adds 25% visibility boost
   */
  static calculateVisibilityBoost(multiplier: number): number {
    const boostLevel = Math.floor(multiplier);
    return Math.min(boostLevel * this.VISIBILITY_BOOST_RATE, 10.0); // Max 1000% visibility
  }

  /**
   * Calculate estimated revenue increase
   */
  static calculateRevenueIncrease(
    basePrice: number,
    multiplier: number,
    visibilityBoost: number,
    estimatedMonthlyViews: number
  ): number {
    // Revenue = basePrice * multiplier * (1 + visibilityBoost) * conversionRate * views
    const conversionRate = 0.02; // 2% conversion rate
    const adjustedPrice = basePrice * multiplier;
    const visibilityMultiplier = 1 + visibilityBoost / 100;

    return adjustedPrice * visibilityMultiplier * conversionRate * estimatedMonthlyViews;
  }

  /**
   * Process purchase and update product multiplier
   */
  static async processPurchase(productId: string, quantity = 1): Promise<ExponentialBoost | null> {
    const db = await getDb();
    if (!db) return null;

    try {
      // Get current product data
      const product = await db
        .select()
        .from(yinAITechYangProducts)
        .where(eq(yinAITechYangProducts.uid, productId))
        .limit(1);

      if (!product || product.length === 0) {
        console.error(`[ExponentialMultiplier] Product not found: ${productId}`);
        return null;
      }

      const currentProduct = product[0];
      const currentPurchaseCount = (currentProduct.purchaseCount || 0) + quantity;
      const currentMultiplier = this.calculateMultiplier(currentPurchaseCount - quantity);
      const nextMultiplier = this.calculateMultiplier(currentPurchaseCount);
      const visibilityBoost = this.calculateVisibilityBoost(nextMultiplier);

      // Estimate monthly revenue (assuming 1000 monthly views per product)
      const estimatedMonthlyViews = 1000;
      const estimatedRevenueIncrease = this.calculateRevenueIncrease(
        this.BASE_PRICE,
        nextMultiplier,
        visibilityBoost,
        estimatedMonthlyViews
      );

      // Update product with new multiplier and purchase count
      await db
        .update(yinAITechYangProducts)
        .set({
          purchaseCount: currentPurchaseCount,
          multiplier: nextMultiplier.toString(),
          visibilityBoost: visibilityBoost.toString(),
          lastPurchaseDate: new Date(),
        })
        .where(eq(yinAITechYangProducts.uid, productId));

      console.log(
        `[ExponentialMultiplier] Purchase processed: ${productId} | Purchases: ${currentPurchaseCount} | Multiplier: ${nextMultiplier.toFixed(2)}x`
      );

      return {
        productId,
        currentMultiplier,
        nextMultiplier,
        purchaseCount: currentPurchaseCount,
        visibilityBoost,
        estimatedRevenueIncrease,
        lastUpdated: new Date(),
      };
    } catch (error) {
      console.error('[ExponentialMultiplier] Error processing purchase:', error);
      return null;
    }
  }

  /**
   * Get product performance metrics
   */
  static async getProductPerformance(productId: string): Promise<ProductPerformance | null> {
    const db = await getDb();
    if (!db) return null;

    try {
      const product = await db
        .select()
        .from(yinAITechYangProducts)
        .where(eq(yinAITechYangProducts.uid, productId))
        .limit(1);

      if (!product || product.length === 0) return null;

      const p = product[0];
      const multiplierVal = typeof p.multiplier === 'string' ? parseFloat(p.multiplier) : (p.multiplier as number) || 1.0;
      const visibilityBoost = this.calculateVisibilityBoost(multiplierVal);
      const visibilityScore = Math.min(100, multiplierVal * 10); // Normalized to 0-100

      // Calculate growth trend
      const purchaseCount = p.purchaseCount || 0;
      let growthTrend: 'accelerating' | 'stable' | 'declining' = 'stable';

      if (purchaseCount > 10 && multiplierVal > 5) {
        growthTrend = 'accelerating';
      } else if (purchaseCount < 3) {
        growthTrend = 'declining';
      }

      const estimatedMonthlyRevenue = this.calculateRevenueIncrease(
        this.BASE_PRICE,
        multiplierVal,
        visibilityBoost,
        1000
      );

      return {
        productId,
        title: p.title || 'Unknown Product',
        totalPurchases: purchaseCount,
        currentMultiplier: multiplierVal,
        visibilityScore,
        estimatedMonthlyRevenue,
        growthTrend,
      };
    } catch (error) {
      console.error('[ExponentialMultiplier] Error getting product performance:', error);
      return null;
    }
  }

  /**
   * Get top performing products
   */
  static async getTopProducts(limit = 10): Promise<ProductPerformance[]> {
    const db = await getDb();
    if (!db) return [];

    try {
      const products = await db
        .select()
        .from(yinAITechYangProducts)
        .orderBy(sql`${yinAITechYangProducts.multiplier} DESC`)
        .limit(limit);

      const performances: ProductPerformance[] = [];

      for (const product of products) {
        const multiplierVal = typeof product.multiplier === 'string' ? parseFloat(product.multiplier) : (product.multiplier as number) || 1.0;
        const visibilityBoost = this.calculateVisibilityBoost(multiplierVal);
        const visibilityScore = Math.min(100, multiplierVal * 10);
        const purchaseCount = product.purchaseCount || 0;

        let growthTrend: 'accelerating' | 'stable' | 'declining' = 'stable';
        if (purchaseCount > 10 && multiplierVal > 5) {
          growthTrend = 'accelerating';
        } else if (purchaseCount < 3) {
          growthTrend = 'declining';
        }

        const estimatedMonthlyRevenue = this.calculateRevenueIncrease(
          this.BASE_PRICE,
          multiplierVal,
          visibilityBoost,
          1000
        );

        performances.push({
          productId: product.uid || '',
          title: product.title || 'Unknown',
          totalPurchases: purchaseCount,
          currentMultiplier: multiplierVal,
          visibilityScore,
          estimatedMonthlyRevenue,
          growthTrend,
        });
      }

      return performances;
    } catch (error) {
      console.error('[ExponentialMultiplier] Error getting top products:', error);
      return [];
    }
  }

  /**
   * Calculate projected multiplier after N purchases
   */
  static projectMultiplier(currentPurchaseCount: number, additionalPurchases: number): number {
    const projectedCount = currentPurchaseCount + additionalPurchases;
    return this.calculateMultiplier(projectedCount);
  }

  /**
   * Get multiplier statistics
   */
  static async getMultiplierStatistics(): Promise<any> {
    const db = await getDb();
    if (!db) return {};

    try {
      const stats = await db
        .select({
          totalProducts: sql<number>`COUNT(*)`,
          avgMultiplier: sql<string>`AVG(${yinAITechYangProducts.multiplier})`,
          maxMultiplier: sql<string>`MAX(${yinAITechYangProducts.multiplier})`,
          minMultiplier: sql<string>`MIN(${yinAITechYangProducts.multiplier})`,
          totalPurchases: sql<number>`SUM(${yinAITechYangProducts.purchaseCount})`,
        })
        .from(yinAITechYangProducts);

      const s = stats[0] || {};
      const avgMult = typeof s.avgMultiplier === 'string' ? parseFloat(s.avgMultiplier) : (s.avgMultiplier as number) || 1.0;

      return {
        totalProducts: s.totalProducts || 0,
        averageMultiplier: (avgMult).toFixed(2),
        maxMultiplier: (typeof s.maxMultiplier === 'string' ? parseFloat(s.maxMultiplier) : s.maxMultiplier || 1.0).toFixed(2),
        minMultiplier: (typeof s.minMultiplier === 'string' ? parseFloat(s.minMultiplier) : s.minMultiplier || 1.0).toFixed(2),
        totalPurchases: s.totalPurchases || 0,
        estimatedTotalRevenue: this.calculateRevenueIncrease(
          this.BASE_PRICE,
          avgMult,
          this.calculateVisibilityBoost(avgMult),
          1000 * (s.totalProducts || 1)
        ),
      };
    } catch (error) {
      console.error('[ExponentialMultiplier] Error getting statistics:', error);
      return {};
    }
  }

  /**
   * Simulate purchase impact
   */
  static simulatePurchaseImpact(
    currentPurchaseCount: number,
    purchasesToAdd: number
  ): {
    currentMultiplier: number;
    projectedMultiplier: number;
    multiplierIncrease: number;
    percentageIncrease: number;
    revenueImpact: number;
  } {
    const currentMultiplier = this.calculateMultiplier(currentPurchaseCount);
    const projectedMultiplier = this.calculateMultiplier(currentPurchaseCount + purchasesToAdd);
    const multiplierIncrease = projectedMultiplier - currentMultiplier;
    const percentageIncrease = (multiplierIncrease / currentMultiplier) * 100;

    const currentRevenue = this.calculateRevenueIncrease(
      this.BASE_PRICE,
      currentMultiplier,
      this.calculateVisibilityBoost(currentMultiplier),
      1000
    );

    const projectedRevenue = this.calculateRevenueIncrease(
      this.BASE_PRICE,
      projectedMultiplier,
      this.calculateVisibilityBoost(projectedMultiplier),
      1000
    );

    const revenueImpact = projectedRevenue - currentRevenue;

    return {
      currentMultiplier,
      projectedMultiplier,
      multiplierIncrease,
      percentageIncrease,
      revenueImpact,
    };
  }

  /**
   * Reset multiplier for a product
   */
  static async resetMultiplier(productId: string): Promise<boolean> {
    const db = await getDb();
    if (!db) return false;

    try {
      await db
        .update(yinAITechYangProducts)
        .set({
          multiplier: '1.0000',
          purchaseCount: 0,
          visibilityBoost: '0',
        })
        .where(eq(yinAITechYangProducts.uid, productId));

      console.log(`[ExponentialMultiplier] Multiplier reset for product: ${productId}`);
      return true;
    } catch (error) {
      console.error('[ExponentialMultiplier] Error resetting multiplier:', error);
      return false;
    }
  }

  /**
   * Get growth potential for product
   */
  static getGrowthPotential(currentMultiplier: number): {
    nextLevel: number;
    purchasesNeeded: number;
    estimatedTimeToNextLevel: string;
  } {
    // Find next multiplier level (round up to nearest 0.5)
    const nextLevel = Math.ceil(currentMultiplier * 2) / 2;

    // Calculate purchases needed to reach next level
    // multiplier = 1 * 1.15^n => n = log(multiplier) / log(1.15)
    const currentPurchases = Math.log(currentMultiplier) / Math.log(this.EXPONENTIAL_FACTOR);
    const nextPurchases = Math.log(nextLevel) / Math.log(this.EXPONENTIAL_FACTOR);
    const purchasesNeeded = Math.ceil(nextPurchases - currentPurchases);

    // Estimate time assuming 5 purchases per day
    const daysNeeded = Math.ceil(purchasesNeeded / 5);
    const estimatedTimeToNextLevel = `${daysNeeded} days`;

    return {
      nextLevel,
      purchasesNeeded,
      estimatedTimeToNextLevel,
    };
  }
}
