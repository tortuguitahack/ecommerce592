import { getDb } from '../db';
import { yinAITechYangProducts, syncEvents } from '../../drizzle/schema';
import { eq, sql } from 'drizzle-orm';
import crypto from 'crypto';

export interface PurchaseEvent {
  productId: string;
  productTitle: string;
  platform: 'stripe' | 'gumroad' | 'lemon' | 'whop' | 'kofi';
  purchaseAmount: number;
  customerId: string;
  timestamp: Date;
  transactionId: string;
  metadata?: Record<string, any>;
}

export interface WebhookSignatureValidation {
  isValid: boolean;
  error?: string;
}

export interface ProcessingResult {
  success: boolean;
  productId: string;
  previousMultiplier: number;
  newMultiplier: number;
  badgesAdded: string[];
  badgesRemoved: string[];
  message: string;
}

export class PurchaseWebhookProcessor {
  /**
   * Validate Stripe webhook signature
   */
  static validateStripeSignature(
    body: string,
    signature: string,
    secret: string
  ): WebhookSignatureValidation {
    try {
      const timestamp = signature.split(',')[0].split('=')[1];
      const hash = signature.split(',')[1].split('=')[1];

      const signedContent = `${timestamp}.${body}`;
      const expectedHash = crypto
        .createHmac('sha256', secret)
        .update(signedContent)
        .digest('hex');

      if (hash !== expectedHash) {
        return {
          isValid: false,
          error: 'Invalid Stripe signature',
        };
      }

      // Check timestamp is not too old (5 minutes)
      const now = Math.floor(Date.now() / 1000);
      const signedTime = parseInt(timestamp);
      if (now - signedTime > 300) {
        return {
          isValid: false,
          error: 'Webhook timestamp too old',
        };
      }

      return { isValid: true };
    } catch (error) {
      return {
        isValid: false,
        error: `Signature validation error: ${error}`,
      };
    }
  }

  /**
   * Validate Gumroad webhook signature
   */
  static validateGumroadSignature(
    body: string,
    signature: string,
    secret: string
  ): WebhookSignatureValidation {
    try {
      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(body)
        .digest('hex');

      if (signature !== expectedSignature) {
        return {
          isValid: false,
          error: 'Invalid Gumroad signature',
        };
      }

      return { isValid: true };
    } catch (error) {
      return {
        isValid: false,
        error: `Signature validation error: ${error}`,
      };
    }
  }

  /**
   * Validate Lemon Squeezy webhook signature
   */
  static validateLemonSignature(
    body: string,
    signature: string,
    secret: string
  ): WebhookSignatureValidation {
    try {
      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(body)
        .digest('hex');

      if (signature !== expectedSignature) {
        return {
          isValid: false,
          error: 'Invalid Lemon Squeezy signature',
        };
      }

      return { isValid: true };
    } catch (error) {
      return {
        isValid: false,
        error: `Signature validation error: ${error}`,
      };
    }
  }

  /**
   * Validate Whop webhook signature
   */
  static validateWhopSignature(
    body: string,
    signature: string,
    secret: string
  ): WebhookSignatureValidation {
    try {
      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(body)
        .digest('hex');

      if (signature !== expectedSignature) {
        return {
          isValid: false,
          error: 'Invalid Whop signature',
        };
      }

      return { isValid: true };
    } catch (error) {
      return {
        isValid: false,
        error: `Signature validation error: ${error}`,
      };
    }
  }

  /**
   * Validate Ko-fi webhook signature
   */
  static validateKofiSignature(
    body: string,
    signature: string,
    secret: string
  ): WebhookSignatureValidation {
    try {
      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(body)
        .digest('hex');

      if (signature !== expectedSignature) {
        return {
          isValid: false,
          error: 'Invalid Ko-fi signature',
        };
      }

      return { isValid: true };
    } catch (error) {
      return {
        isValid: false,
        error: `Signature validation error: ${error}`,
      };
    }
  }

  /**
   * Process purchase event and update product multiplier
   */
  static async processPurchase(event: PurchaseEvent): Promise<ProcessingResult> {
    const db = await getDb();
    if (!db) {
      return {
        success: false,
        productId: event.productId,
        previousMultiplier: 0,
        newMultiplier: 0,
        badgesAdded: [],
        badgesRemoved: [],
        message: 'Database connection failed',
      };
    }

    try {
      // Get current product
      const product = await db
        .select()
        .from(yinAITechYangProducts)
        .where(eq(yinAITechYangProducts.uid, event.productId))
        .limit(1);

      if (!product || product.length === 0) {
        return {
          success: false,
          productId: event.productId,
          previousMultiplier: 0,
          newMultiplier: 0,
          badgesAdded: [],
          badgesRemoved: [],
          message: `Product not found: ${event.productId}`,
        };
      }

      const currentProduct = product[0];
      const previousPurchaseCount = (currentProduct.purchaseCount as number) || 0;
      const previousMultiplier = this.parseMultiplier(currentProduct.multiplier);
      const productNumId = parseInt(event.productId) || currentProduct.id;

      // Calculate new purchase count
      const newPurchaseCount = previousPurchaseCount + 1;

      // Calculate new multiplier (1.0 * 1.15^purchaseCount)
      const newMultiplier = Math.min(1.0 * Math.pow(1.15, newPurchaseCount), 100);

      // Calculate visibility boost
      const newVisibilityBoost = Math.min(Math.floor(newMultiplier) * 0.25, 10.0);

      // Determine badges
      const previousBadges = this.determineBadges(
        previousMultiplier,
        previousPurchaseCount,
        currentProduct.createdAt
      );
      const newBadges = this.determineBadges(newMultiplier, newPurchaseCount, currentProduct.createdAt);

      const badgesAdded = newBadges.filter((b) => !previousBadges.includes(b));
      const badgesRemoved = previousBadges.filter((b) => !newBadges.includes(b));

      // Update product
      await db
        .update(yinAITechYangProducts)
        .set({
          purchaseCount: newPurchaseCount,
          multiplier: newMultiplier.toString(),
          visibilityBoost: newVisibilityBoost.toString(),
          updatedAt: new Date(),
        })
        .where(eq(yinAITechYangProducts.id, productNumId));

      // Log sync event
      await db.insert(syncEvents).values({
        productId: parseInt(event.productId),
        eventType: 'purchase_processed',
        status: 'success',
        source: event.platform,
        details: {
          previousMultiplier,
          newMultiplier,
          previousPurchaseCount,
          newPurchaseCount,
          badgesAdded,
          badgesRemoved,
          transactionId: event.transactionId,
        },
      });

      return {
        success: true,
        productId: event.productId,
        previousMultiplier,
        newMultiplier: parseFloat(newMultiplier.toFixed(2)),
        badgesAdded,
        badgesRemoved,
        message: `Purchase processed successfully. Multiplier: ${previousMultiplier.toFixed(2)}x → ${newMultiplier.toFixed(2)}x`,
      };
    } catch (error) {
      console.error('[PurchaseWebhookProcessor] Error processing purchase:', error);

      // Log error event
      try {
        await db?.insert(syncEvents).values({
          productId: parseInt(event.productId),
          eventType: 'purchase_processed',
          status: 'failed',
          source: event.platform,
          details: {
            error: String(error),
            transactionId: event.transactionId,
          },
        });
      } catch (logError) {
        console.error('[PurchaseWebhookProcessor] Error logging event:', logError);
      }

      return {
        success: false,
        productId: event.productId,
        previousMultiplier: 0,
        newMultiplier: 0,
        badgesAdded: [],
        badgesRemoved: [],
        message: `Error processing purchase: ${error}`,
      };
    }
  }

  /**
   * Determine badges based on product metrics
   */
  private static determineBadges(
    multiplier: number,
    purchaseCount: number,
    createdAt?: Date
  ): string[] {
    const badges: string[] = [];

    // Trending badge
    if (purchaseCount > 10 && multiplier > 5) {
      badges.push('trending');
    }

    // Hot badge
    if (multiplier >= 50 && multiplier < 100) {
      badges.push('hot');
    }

    // Elite badge
    if (multiplier >= 100) {
      badges.push('elite');
    }

    // Viral badge
    if (purchaseCount > 1000) {
      badges.push('viral');
    }

    // Legendary badge
    if (purchaseCount >= 100 && multiplier >= 10) {
      badges.push('legendary');
    }

    // Rising star badge
    if (multiplier > 5 && purchaseCount < 20) {
      badges.push('rising_star');
    }

    // Newcomer badge
    if (createdAt) {
      const daysSinceCreation = Math.floor(
        (new Date().getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysSinceCreation < 7) {
        badges.push('newcomer');
      }
    }

    return badges;
  }

  /**
   * Parse multiplier from string or number
   */
  private static parseMultiplier(value: any): number {
    if (typeof value === 'string') {
      return parseFloat(value) || 1.0;
    }
    return (value as number) || 1.0;
  }

  /**
   * Get webhook statistics
   */
  static async getWebhookStatistics() {
    const db = await getDb();
    if (!db) return {};

    try {
      const stats = await db
        .select({
          totalProcessed: sql<number>`COUNT(*)`,
          successCount: sql<number>`SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END)`,
          errorCount: sql<number>`SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END)`,
          stripeCount: sql<number>`SUM(CASE WHEN source = 'stripe' THEN 1 ELSE 0 END)`,
          gumroadCount: sql<number>`SUM(CASE WHEN source = 'gumroad' THEN 1 ELSE 0 END)`,
          lemonCount: sql<number>`SUM(CASE WHEN source = 'lemon' THEN 1 ELSE 0 END)`,
          whopCount: sql<number>`SUM(CASE WHEN source = 'whop' THEN 1 ELSE 0 END)`,
          kofiCount: sql<number>`SUM(CASE WHEN source = 'kofi' THEN 1 ELSE 0 END)`,
        })
        .from(syncEvents)
        .where(eq(syncEvents.eventType, 'purchase_processed'));

      const s = stats[0] || {};

      return {
        totalProcessed: s.totalProcessed || 0,
        successCount: s.successCount || 0,
        errorCount: s.errorCount || 0,
        successRate: s.totalProcessed ? ((s.successCount || 0) / s.totalProcessed * 100).toFixed(2) : '0',
        byPlatform: {
          stripe: s.stripeCount || 0,
          gumroad: s.gumroadCount || 0,
          lemon: s.lemonCount || 0,
          whop: s.whopCount || 0,
          kofi: s.kofiCount || 0,
        },
      };
    } catch (error) {
      console.error('[PurchaseWebhookProcessor] Error getting statistics:', error);
      return {};
    }
  }

  /**
   * Get recent webhook events
   */
  static async getRecentEvents(limit: number = 50) {
    const db = await getDb();
    if (!db) return [];

    try {
      const events = await db
        .select()
        .from(syncEvents)
        .where(eq(syncEvents.eventType, 'purchase_processed'))
        .orderBy(sql`${syncEvents.createdAt} DESC`)
        .limit(limit);

      return events.map((e) => ({
        productId: e.productId,
        platform: e.source,
        status: e.status,
        details: e.details ? (typeof e.details === 'string' ? JSON.parse(e.details) : e.details) : {},
        createdAt: e.createdAt,
      }));
    } catch (error) {
      console.error('[PurchaseWebhookProcessor] Error getting recent events:', error);
      return [];
    }
  }
}
