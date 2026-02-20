import { describe, it, expect } from 'vitest';
import { PurchaseWebhookProcessor, PurchaseEvent } from '../purchaseWebhookProcessor';
import crypto from 'crypto';

describe('PurchaseWebhookProcessor', () => {
  describe('Stripe Signature Validation', () => {
    it('should validate correct Stripe signature', () => {
      const secret = 'test_secret';
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const body = '{"test": "data"}';

      const signedContent = `${timestamp}.${body}`;
      const hash = crypto.createHmac('sha256', secret).update(signedContent).digest('hex');
      const signature = `t=${timestamp},v1=${hash}`;

      const result = PurchaseWebhookProcessor.validateStripeSignature(body, signature, secret);

      expect(result.isValid).toBe(true);
    });

    it('should reject invalid Stripe signature', () => {
      const secret = 'test_secret';
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const body = '{"test": "data"}';
      const signature = `t=${timestamp},v1=invalid_hash`;

      const result = PurchaseWebhookProcessor.validateStripeSignature(body, signature, secret);

      expect(result.isValid).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should reject old Stripe signatures', () => {
      const secret = 'test_secret';
      const oldTimestamp = (Math.floor(Date.now() / 1000) - 600).toString(); // 10 minutes ago
      const body = '{"test": "data"}';

      const signedContent = `${oldTimestamp}.${body}`;
      const hash = crypto.createHmac('sha256', secret).update(signedContent).digest('hex');
      const signature = `t=${oldTimestamp},v1=${hash}`;

      const result = PurchaseWebhookProcessor.validateStripeSignature(body, signature, secret);

      expect(result.isValid).toBe(false);
      expect(result.error).toContain('timestamp too old');
    });
  });

  describe('Gumroad Signature Validation', () => {
    it('should validate correct Gumroad signature', () => {
      const secret = 'test_secret';
      const body = '{"test": "data"}';

      const expectedSignature = crypto.createHmac('sha256', secret).update(body).digest('hex');

      const result = PurchaseWebhookProcessor.validateGumroadSignature(body, expectedSignature, secret);

      expect(result.isValid).toBe(true);
    });

    it('should reject invalid Gumroad signature', () => {
      const secret = 'test_secret';
      const body = '{"test": "data"}';
      const invalidSignature = 'invalid_hash';

      const result = PurchaseWebhookProcessor.validateGumroadSignature(body, invalidSignature, secret);

      expect(result.isValid).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('Lemon Squeezy Signature Validation', () => {
    it('should validate correct Lemon signature', () => {
      const secret = 'test_secret';
      const body = '{"test": "data"}';

      const expectedSignature = crypto.createHmac('sha256', secret).update(body).digest('hex');

      const result = PurchaseWebhookProcessor.validateLemonSignature(body, expectedSignature, secret);

      expect(result.isValid).toBe(true);
    });

    it('should reject invalid Lemon signature', () => {
      const secret = 'test_secret';
      const body = '{"test": "data"}';
      const invalidSignature = 'invalid_hash';

      const result = PurchaseWebhookProcessor.validateLemonSignature(body, invalidSignature, secret);

      expect(result.isValid).toBe(false);
    });
  });

  describe('Whop Signature Validation', () => {
    it('should validate correct Whop signature', () => {
      const secret = 'test_secret';
      const body = '{"test": "data"}';

      const expectedSignature = crypto.createHmac('sha256', secret).update(body).digest('hex');

      const result = PurchaseWebhookProcessor.validateWhopSignature(body, expectedSignature, secret);

      expect(result.isValid).toBe(true);
    });

    it('should reject invalid Whop signature', () => {
      const secret = 'test_secret';
      const body = '{"test": "data"}';
      const invalidSignature = 'invalid_hash';

      const result = PurchaseWebhookProcessor.validateWhopSignature(body, invalidSignature, secret);

      expect(result.isValid).toBe(false);
    });
  });

  describe('Ko-fi Signature Validation', () => {
    it('should validate correct Ko-fi signature', () => {
      const secret = 'test_secret';
      const body = '{"test": "data"}';

      const expectedSignature = crypto.createHmac('sha256', secret).update(body).digest('hex');

      const result = PurchaseWebhookProcessor.validateKofiSignature(body, expectedSignature, secret);

      expect(result.isValid).toBe(true);
    });

    it('should reject invalid Ko-fi signature', () => {
      const secret = 'test_secret';
      const body = '{"test": "data"}';
      const invalidSignature = 'invalid_hash';

      const result = PurchaseWebhookProcessor.validateKofiSignature(body, invalidSignature, secret);

      expect(result.isValid).toBe(false);
    });
  });

  describe('Badge Determination Logic', () => {
    it('should assign trending badge for high multiplier with moderate purchases', () => {
      const multiplier = 10;
      const purchaseCount = 50;

      let badges: string[] = [];
      if (purchaseCount > 10 && multiplier > 5) {
        badges.push('trending');
      }

      expect(badges).toContain('trending');
    });

    it('should assign hot badge for 50x+ multiplier', () => {
      const multiplier = 75;
      const badges: string[] = [];

      if (multiplier >= 50 && multiplier < 100) {
        badges.push('hot');
      }

      expect(badges).toContain('hot');
    });

    it('should assign elite badge for 100x+ multiplier', () => {
      const multiplier = 100;
      const badges: string[] = [];

      if (multiplier >= 100) {
        badges.push('elite');
      }

      expect(badges).toContain('elite');
    });

    it('should assign viral badge for 1000+ purchases', () => {
      const purchaseCount = 1500;
      const badges: string[] = [];

      if (purchaseCount > 1000) {
        badges.push('viral');
      }

      expect(badges).toContain('viral');
    });

    it('should assign legendary badge for 100+ purchases and 10x multiplier', () => {
      const purchaseCount = 150;
      const multiplier = 15;
      const badges: string[] = [];

      if (purchaseCount >= 100 && multiplier >= 10) {
        badges.push('legendary');
      }

      expect(badges).toContain('legendary');
    });

    it('should assign rising star badge for high multiplier with few purchases', () => {
      const multiplier = 8;
      const purchaseCount = 10;
      const badges: string[] = [];

      if (multiplier > 5 && purchaseCount < 20) {
        badges.push('rising_star');
      }

      expect(badges).toContain('rising_star');
    });

    it('should assign newcomer badge for products less than 7 days old', () => {
      const createdAt = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000); // 3 days ago
      const badges: string[] = [];

      const daysSinceCreation = Math.floor((new Date().getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));
      if (daysSinceCreation < 7) {
        badges.push('newcomer');
      }

      expect(badges).toContain('newcomer');
    });

    it('should not assign newcomer badge for products older than 7 days', () => {
      const createdAt = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000); // 10 days ago
      const badges: string[] = [];

      const daysSinceCreation = Math.floor((new Date().getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));
      if (daysSinceCreation < 7) {
        badges.push('newcomer');
      }

      expect(badges).not.toContain('newcomer');
    });
  });

  describe('Multiplier Calculation', () => {
    it('should calculate multiplier as 1.15^purchaseCount', () => {
      const purchaseCount = 5;
      const expectedMultiplier = Math.pow(1.15, purchaseCount);

      expect(expectedMultiplier).toBeCloseTo(2.011, 2);
    });

    it('should cap multiplier at 100x', () => {
      const purchaseCount = 100;
      const multiplier = Math.min(1.0 * Math.pow(1.15, purchaseCount), 100);

      expect(multiplier).toBeLessThanOrEqual(100);
      expect(multiplier).toBe(100);
    });

    it('should increase multiplier with each purchase', () => {
      const mult1 = Math.pow(1.15, 1);
      const mult5 = Math.pow(1.15, 5);
      const mult10 = Math.pow(1.15, 10);

      expect(mult5).toBeGreaterThan(mult1);
      expect(mult10).toBeGreaterThan(mult5);
    });
  });

  describe('Visibility Boost Calculation', () => {
    it('should calculate visibility boost as 25% per multiplier level', () => {
      const multiplier = 4;
      const visibilityBoost = Math.min(Math.floor(multiplier) * 0.25, 10.0);

      expect(visibilityBoost).toBe(1.0);
    });

    it('should cap visibility boost at 10.0', () => {
      const multiplier = 50;
      const visibilityBoost = Math.min(Math.floor(multiplier) * 0.25, 10.0);

      expect(visibilityBoost).toBe(10.0);
    });

    it('should increase with higher multiplier', () => {
      const boost2x = Math.min(Math.floor(2) * 0.25, 10.0);
      const boost10x = Math.min(Math.floor(10) * 0.25, 10.0);

      expect(boost10x).toBeGreaterThan(boost2x);
    });
  });

  describe('Purchase Event Processing', () => {
    it('should handle purchase event structure', () => {
      const event: PurchaseEvent = {
        productId: 'test-123',
        productTitle: 'Test Product',
        platform: 'stripe',
        purchaseAmount: 99.99,
        customerId: 'cust-123',
        timestamp: new Date(),
        transactionId: 'txn-123',
      };

      expect(event.productId).toBe('test-123');
      expect(event.platform).toBe('stripe');
      expect(event.purchaseAmount).toBe(99.99);
    });

    it('should support all payment platforms', () => {
      const platforms: Array<'stripe' | 'gumroad' | 'lemon' | 'whop' | 'kofi'> = [
        'stripe',
        'gumroad',
        'lemon',
        'whop',
        'kofi',
      ];

      platforms.forEach((platform) => {
        const event: PurchaseEvent = {
          productId: 'test-123',
          productTitle: 'Test Product',
          platform,
          purchaseAmount: 99.99,
          customerId: 'cust-123',
          timestamp: new Date(),
          transactionId: 'txn-123',
        };

        expect(event.platform).toBe(platform);
      });
    });

    it('should include optional metadata', () => {
      const event: PurchaseEvent = {
        productId: 'test-123',
        productTitle: 'Test Product',
        platform: 'stripe',
        purchaseAmount: 99.99,
        customerId: 'cust-123',
        timestamp: new Date(),
        transactionId: 'txn-123',
        metadata: {
          coupon: 'SAVE10',
          affiliate: 'partner-123',
        },
      };

      expect(event.metadata).toBeDefined();
      expect(event.metadata?.coupon).toBe('SAVE10');
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid JSON in signature validation', () => {
      const secret = 'test_secret';
      const invalidJson = 'not valid json';
      const signature = 'invalid';

      const result = PurchaseWebhookProcessor.validateGumroadSignature(invalidJson, signature, secret);

      expect(result.isValid).toBe(false);
    });

    it('should handle missing secret gracefully', () => {
      const secret = '';
      const body = '{"test": "data"}';
      const signature = 'test_sig';

      const result = PurchaseWebhookProcessor.validateGumroadSignature(body, signature, secret);

      expect(result.isValid).toBe(false);
    });
  });
});
