import { describe, it, expect, beforeEach } from 'vitest';
import { ExponentialMultiplier } from '../exponentialMultiplier';

describe('ExponentialMultiplier', () => {
  describe('calculateMultiplier', () => {
    it('should return 1.0 for 0 purchases', () => {
      const result = ExponentialMultiplier.calculateMultiplier(0);
      expect(result).toBe(1.0);
    });

    it('should return 1.15 for 1 purchase', () => {
      const result = ExponentialMultiplier.calculateMultiplier(1);
      expect(result).toBeCloseTo(1.15, 2);
    });

    it('should return 2.01 for 5 purchases', () => {
      const result = ExponentialMultiplier.calculateMultiplier(5);
      expect(result).toBeCloseTo(2.01, 1);
    });

    it('should return 4.05 for 10 purchases', () => {
      const result = ExponentialMultiplier.calculateMultiplier(10);
      expect(result).toBeCloseTo(4.05, 1);
    });

    it('should cap at 100x for high purchase counts', () => {
      const result = ExponentialMultiplier.calculateMultiplier(100);
      expect(result).toBeLessThanOrEqual(100);
    });

    it('should increase exponentially', () => {
      const m1 = ExponentialMultiplier.calculateMultiplier(1);
      const m5 = ExponentialMultiplier.calculateMultiplier(5);
      const m10 = ExponentialMultiplier.calculateMultiplier(10);
      expect(m5).toBeGreaterThan(m1);
      expect(m10).toBeGreaterThan(m5);
    });
  });

  describe('calculateVisibilityBoost', () => {
    it('should return 0.25 for multiplier 1.0', () => {
      const result = ExponentialMultiplier.calculateVisibilityBoost(1.0);
      expect(result).toBeCloseTo(0.25, 1);
    });

    it('should return 0.25 for multiplier 1.5', () => {
      const result = ExponentialMultiplier.calculateVisibilityBoost(1.5);
      expect(result).toBeCloseTo(0.25, 1);
    });

    it('should return 1.25 for multiplier 5.0', () => {
      const result = ExponentialMultiplier.calculateVisibilityBoost(5.0);
      expect(result).toBeCloseTo(1.25, 1);
    });

    it('should cap at 10.0 (1000% visibility)', () => {
      const result = ExponentialMultiplier.calculateVisibilityBoost(100.0);
      expect(result).toBeLessThanOrEqual(10.0);
    });
  });

  describe('calculateRevenueIncrease', () => {
    it('should calculate revenue correctly', () => {
      const basePrice = 9.99;
      const multiplier = 2.0;
      const visibilityBoost = 0.5;
      const monthlyViews = 1000;

      const result = ExponentialMultiplier.calculateRevenueIncrease(
        basePrice,
        multiplier,
        visibilityBoost,
        monthlyViews
      );

      // Revenue = 9.99 * 2.0 * 1.005 * 0.02 * 1000 = 401.598
      expect(result).toBeGreaterThan(0);
      expect(result).toBeCloseTo(401.6, 0);
    });

    it('should increase with higher multiplier', () => {
      const basePrice = 9.99;
      const monthlyViews = 1000;
      const visibilityBoost = 0.5;

      const revenue1x = ExponentialMultiplier.calculateRevenueIncrease(basePrice, 1.0, visibilityBoost, monthlyViews);
      const revenue2x = ExponentialMultiplier.calculateRevenueIncrease(basePrice, 2.0, visibilityBoost, monthlyViews);
      const revenue5x = ExponentialMultiplier.calculateRevenueIncrease(basePrice, 5.0, visibilityBoost, monthlyViews);

      expect(revenue2x).toBeGreaterThan(revenue1x);
      expect(revenue5x).toBeGreaterThan(revenue2x);
    });
  });

  describe('projectMultiplier', () => {
    it('should project multiplier correctly', () => {
      const current = ExponentialMultiplier.projectMultiplier(5, 5);
      const expected = ExponentialMultiplier.calculateMultiplier(10);
      expect(current).toBeCloseTo(expected, 2);
    });

    it('should handle 0 additional purchases', () => {
      const current = ExponentialMultiplier.projectMultiplier(5, 0);
      const expected = ExponentialMultiplier.calculateMultiplier(5);
      expect(current).toBeCloseTo(expected, 2);
    });
  });

  describe('simulatePurchaseImpact', () => {
    it('should calculate impact correctly', () => {
      const result = ExponentialMultiplier.simulatePurchaseImpact(5, 5);

      expect(result.currentMultiplier).toBeCloseTo(ExponentialMultiplier.calculateMultiplier(5), 2);
      expect(result.projectedMultiplier).toBeCloseTo(ExponentialMultiplier.calculateMultiplier(10), 2);
      expect(result.multiplierIncrease).toBeGreaterThan(0);
      expect(result.percentageIncrease).toBeGreaterThan(0);
      expect(result.revenueImpact).toBeGreaterThan(0);
    });

    it('should show positive revenue impact', () => {
      const result = ExponentialMultiplier.simulatePurchaseImpact(0, 10);
      expect(result.revenueImpact).toBeGreaterThan(0);
    });
  });

  describe('getGrowthPotential', () => {
    it('should calculate growth potential', () => {
      const result = ExponentialMultiplier.getGrowthPotential(2.0);

      expect(result.nextLevel).toBeGreaterThanOrEqual(2.0);
      expect(result.purchasesNeeded).toBeGreaterThanOrEqual(0);
      expect(result.estimatedTimeToNextLevel).toContain('days');
    });

    it('should handle low multipliers', () => {
      const result = ExponentialMultiplier.getGrowthPotential(1.0);
      expect(result.nextLevel).toBeGreaterThanOrEqual(1.0);
      expect(result.purchasesNeeded).toBeGreaterThanOrEqual(0);
    });

    it('should handle high multipliers', () => {
      const result = ExponentialMultiplier.getGrowthPotential(50.0);
      expect(result.nextLevel).toBeGreaterThanOrEqual(50.0);
      expect(result.purchasesNeeded).toBeGreaterThanOrEqual(0);
    });
  });

  describe('getMultiplierStatistics', () => {
    it('should return statistics object', async () => {
      const result = await ExponentialMultiplier.getMultiplierStatistics();

      expect(result).toHaveProperty('totalProducts');
      expect(result).toHaveProperty('averageMultiplier');
      expect(result).toHaveProperty('maxMultiplier');
      expect(result).toHaveProperty('minMultiplier');
      expect(result).toHaveProperty('totalPurchases');
    });
  });

  describe('exponential growth validation', () => {
    it('should follow exponential growth pattern', () => {
      const multipliers = Array.from({ length: 20 }, (_, i) =>
        ExponentialMultiplier.calculateMultiplier(i)
      );

      // Each purchase should increase multiplier by ~15%
      for (let i = 1; i < multipliers.length; i++) {
        const ratio = multipliers[i] / multipliers[i - 1];
        expect(ratio).toBeCloseTo(1.15, 1);
      }
    });

    it('should demonstrate revenue multiplication', () => {
      const basePrice = 9.99;
      const monthlyViews = 1000;
      const visibilityBoost = 0.5;

      const revenues = Array.from({ length: 10 }, (_, i) => {
        const multiplier = ExponentialMultiplier.calculateMultiplier(i * 5);
        return ExponentialMultiplier.calculateRevenueIncrease(
          basePrice,
          multiplier,
          visibilityBoost,
          monthlyViews
        );
      });

      // Revenue should increase or stay stable (due to cap at 100x)
      for (let i = 1; i < revenues.length; i++) {
        expect(revenues[i]).toBeGreaterThanOrEqual(revenues[i - 1] * 0.99);
      }
    });
  });
});
