import { publicProcedure, router } from '../_core/trpc';
import { z } from 'zod';
import { PurchaseWebhookProcessor, PurchaseEvent } from '../integrations/purchaseWebhookProcessor';

export const purchaseWebhooksRouter = router({
  /**
   * Stripe webhook endpoint
   */
  stripeWebhook: publicProcedure
    .input(
      z.object({
        body: z.string(),
        signature: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const secret = process.env.STRIPE_WEBHOOK_SECRET || '';

      // Validate signature
      const validation = PurchaseWebhookProcessor.validateStripeSignature(
        input.body,
        input.signature,
        secret
      );

      if (!validation.isValid) {
        return {
          success: false,
          error: validation.error,
        };
      }

      try {
        const event = JSON.parse(input.body);

        // Handle checkout.session.completed event
        if (event.type === 'checkout.session.completed') {
          const session = event.data.object;

          // Extract product info from metadata
          const productId = session.metadata?.productId;
          const productTitle = session.metadata?.productTitle || 'Unknown';

          if (!productId) {
            return {
              success: false,
              error: 'Product ID not found in metadata',
            };
          }

          const purchaseEvent: PurchaseEvent = {
            productId,
            productTitle,
            platform: 'stripe',
            purchaseAmount: session.amount_total / 100,
            customerId: session.customer,
            timestamp: new Date(event.created * 1000),
            transactionId: session.id,
            metadata: session.metadata,
          };

          const result = await PurchaseWebhookProcessor.processPurchase(purchaseEvent);
          return result;
        }

        return {
          success: true,
          message: 'Event received but not processed',
        };
      } catch (error) {
        return {
          success: false,
          error: `Error processing webhook: ${error}`,
        };
      }
    }),

  /**
   * Gumroad webhook endpoint
   */
  gumroadWebhook: publicProcedure
    .input(
      z.object({
        body: z.string(),
        signature: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const secret = process.env.GUMROAD_WEBHOOK_SECRET || '';

      // Validate signature
      const validation = PurchaseWebhookProcessor.validateGumroadSignature(
        input.body,
        input.signature,
        secret
      );

      if (!validation.isValid) {
        return {
          success: false,
          error: validation.error,
        };
      }

      try {
        const data = JSON.parse(input.body);

        // Handle sale event
        if (data.type === 'sale') {
          const productId = data.product_id;
          const productTitle = data.product_name || 'Unknown';

          if (!productId) {
            return {
              success: false,
              error: 'Product ID not found',
            };
          }

          const purchaseEvent: PurchaseEvent = {
            productId,
            productTitle,
            platform: 'gumroad',
            purchaseAmount: parseFloat(data.price),
            customerId: data.purchaser_id,
            timestamp: new Date(data.created_at),
            transactionId: data.id,
            metadata: data,
          };

          const result = await PurchaseWebhookProcessor.processPurchase(purchaseEvent);
          return result;
        }

        return {
          success: true,
          message: 'Event received but not processed',
        };
      } catch (error) {
        return {
          success: false,
          error: `Error processing webhook: ${error}`,
        };
      }
    }),

  /**
   * Lemon Squeezy webhook endpoint
   */
  lemonWebhook: publicProcedure
    .input(
      z.object({
        body: z.string(),
        signature: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const secret = process.env.LEMON_WEBHOOK_SECRET || '';

      // Validate signature
      const validation = PurchaseWebhookProcessor.validateLemonSignature(
        input.body,
        input.signature,
        secret
      );

      if (!validation.isValid) {
        return {
          success: false,
          error: validation.error,
        };
      }

      try {
        const data = JSON.parse(input.body);

        // Handle order.created event
        if (data.meta.event_name === 'order.created') {
          const order = data.data;
          const productId = order.product_id?.toString();
          const productTitle = order.product_name || 'Unknown';

          if (!productId) {
            return {
              success: false,
              error: 'Product ID not found',
            };
          }

          const purchaseEvent: PurchaseEvent = {
            productId,
            productTitle,
            platform: 'lemon',
            purchaseAmount: parseFloat(order.total),
            customerId: order.customer_id?.toString() || '',
            timestamp: new Date(order.created_at),
            transactionId: order.id?.toString() || '',
            metadata: order,
          };

          const result = await PurchaseWebhookProcessor.processPurchase(purchaseEvent);
          return result;
        }

        return {
          success: true,
          message: 'Event received but not processed',
        };
      } catch (error) {
        return {
          success: false,
          error: `Error processing webhook: ${error}`,
        };
      }
    }),

  /**
   * Whop webhook endpoint
   */
  whopWebhook: publicProcedure
    .input(
      z.object({
        body: z.string(),
        signature: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const secret = process.env.WHOP_WEBHOOK_SECRET || '';

      // Validate signature
      const validation = PurchaseWebhookProcessor.validateWhopSignature(
        input.body,
        input.signature,
        secret
      );

      if (!validation.isValid) {
        return {
          success: false,
          error: validation.error,
        };
      }

      try {
        const data = JSON.parse(input.body);

        // Handle transaction.created event
        if (data.type === 'transaction.created') {
          const transaction = data.data;
          const productId = transaction.product_id;
          const productTitle = transaction.product_name || 'Unknown';

          if (!productId) {
            return {
              success: false,
              error: 'Product ID not found',
            };
          }

          const purchaseEvent: PurchaseEvent = {
            productId,
            productTitle,
            platform: 'whop',
            purchaseAmount: parseFloat(transaction.amount),
            customerId: transaction.customer_id,
            timestamp: new Date(transaction.created_at),
            transactionId: transaction.id,
            metadata: transaction,
          };

          const result = await PurchaseWebhookProcessor.processPurchase(purchaseEvent);
          return result;
        }

        return {
          success: true,
          message: 'Event received but not processed',
        };
      } catch (error) {
        return {
          success: false,
          error: `Error processing webhook: ${error}`,
        };
      }
    }),

  /**
   * Ko-fi webhook endpoint
   */
  kofiWebhook: publicProcedure
    .input(
      z.object({
        body: z.string(),
        signature: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const secret = process.env.KOFI_WEBHOOK_SECRET || '';

      // Validate signature
      const validation = PurchaseWebhookProcessor.validateKofiSignature(
        input.body,
        input.signature,
        secret
      );

      if (!validation.isValid) {
        return {
          success: false,
          error: validation.error,
        };
      }

      try {
        const data = JSON.parse(input.body);

        // Handle donation event
        if (data.type === 'Donation') {
          const productId = data.product_id || 'kofi-donation';
          const productTitle = data.product_name || 'Ko-fi Donation';

          const purchaseEvent: PurchaseEvent = {
            productId,
            productTitle,
            platform: 'kofi',
            purchaseAmount: parseFloat(data.amount),
            customerId: data.from_name,
            timestamp: new Date(data.timestamp),
            transactionId: data.kofi_transaction_id,
            metadata: data,
          };

          const result = await PurchaseWebhookProcessor.processPurchase(purchaseEvent);
          return result;
        }

        return {
          success: true,
          message: 'Event received but not processed',
        };
      } catch (error) {
        return {
          success: false,
          error: `Error processing webhook: ${error}`,
        };
      }
    }),

  /**
   * Get webhook statistics
   */
  getStatistics: publicProcedure.query(async () => {
    return await PurchaseWebhookProcessor.getWebhookStatistics();
  }),

  /**
   * Get recent webhook events
   */
  getRecentEvents: publicProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ input }) => {
      return await PurchaseWebhookProcessor.getRecentEvents(input.limit);
    }),

  /**
   * Manual purchase processing (for testing)
   */
  processPurchaseManual: publicProcedure
    .input(
      z.object({
        productId: z.string(),
        productTitle: z.string(),
        platform: z.enum(['stripe', 'gumroad', 'lemon', 'whop', 'kofi']),
        purchaseAmount: z.number(),
        customerId: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const purchaseEvent: PurchaseEvent = {
        productId: input.productId,
        productTitle: input.productTitle,
        platform: input.platform,
        purchaseAmount: input.purchaseAmount,
        customerId: input.customerId,
        timestamp: new Date(),
        transactionId: `manual-${Date.now()}`,
      };

      return await PurchaseWebhookProcessor.processPurchase(purchaseEvent);
    }),
});
