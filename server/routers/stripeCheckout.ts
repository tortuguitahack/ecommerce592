import { z } from 'zod';
import { publicProcedure, protectedProcedure, router } from '../_core/trpc';
import {
  STRIPE_CHECKOUT_LINKS,
  getCheckoutLink,
  getAllCheckoutLinks,
  getCheckoutLinkByProductId,
  getPaymentUrl,
  recordPaymentEvent,
  getPaymentEvents,
  getPaymentStats,
  getMostPopularCheckoutLink,
} from '../integrations/stripeCheckoutLinks';

export const stripeCheckoutRouter = router({
  // Obtener todos los links de pago
  getAllLinks: publicProcedure.query(async () => {
    return getAllCheckoutLinks();
  }),

  // Obtener un link de pago por ID
  getLink: publicProcedure
    .input(z.string())
    .query(async ({ input }) => {
      return getCheckoutLink(input);
    }),

  // Obtener link de pago por ID de producto
  getLinkByProduct: publicProcedure
    .input(z.number())
    .query(async ({ input }) => {
      return getCheckoutLinkByProductId(input);
    }),

  // Obtener URL de pago para un producto
  getPaymentUrl: publicProcedure
    .input(z.number())
    .query(async ({ input }) => {
      const url = getPaymentUrl(input);
      return { url, success: !!url };
    }),

  // Registrar evento de pago iniciado
  recordPaymentInitiated: protectedProcedure
    .input(
      z.object({
        linkId: z.string(),
        productId: z.number(),
        amount: z.string(),
        currency: z.string().default('USD'),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const event = recordPaymentEvent({
        linkId: input.linkId,
        productId: input.productId,
        status: 'initiated',
        amount: input.amount,
        currency: input.currency,
        metadata: {
          userId: ctx.user.id,
          userEmail: ctx.user.email,
        },
      });

      return event;
    }),

  // Registrar evento de pago completado
  recordPaymentCompleted: protectedProcedure
    .input(
      z.object({
        linkId: z.string(),
        productId: z.number(),
        amount: z.string(),
        currency: z.string().default('USD'),
        sessionId: z.string().optional(),
        customerId: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const event = recordPaymentEvent({
        linkId: input.linkId,
        productId: input.productId,
        status: 'completed',
        amount: input.amount,
        currency: input.currency,
        sessionId: input.sessionId,
        customerId: input.customerId,
        metadata: {
          userId: ctx.user.id,
          userEmail: ctx.user.email,
        },
      });

      return event;
    }),

  // Registrar evento de pago fallido
  recordPaymentFailed: protectedProcedure
    .input(
      z.object({
        linkId: z.string(),
        productId: z.number(),
        amount: z.string(),
        currency: z.string().default('USD'),
        reason: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const event = recordPaymentEvent({
        linkId: input.linkId,
        productId: input.productId,
        status: 'failed',
        amount: input.amount,
        currency: input.currency,
        metadata: {
          userId: ctx.user.id,
          userEmail: ctx.user.email,
          reason: input.reason,
        },
      });

      return event;
    }),

  // Obtener eventos de pago
  getEvents: protectedProcedure
    .input(
      z.object({
        linkId: z.string().optional(),
        productId: z.number().optional(),
        status: z.enum(['initiated', 'completed', 'failed', 'cancelled']).optional(),
        limit: z.number().default(50),
      })
    )
    .query(async ({ input }) => {
      return getPaymentEvents({
        linkId: input.linkId,
        productId: input.productId,
        status: input.status,
        limit: input.limit,
      });
    }),

  // Obtener estadísticas de pagos
  getStats: publicProcedure.query(async () => {
    return getPaymentStats();
  }),

  // Obtener link más popular
  getMostPopular: publicProcedure.query(async () => {
    return getMostPopularCheckoutLink();
  }),

  // Obtener resumen de pagos
  getSummary: publicProcedure.query(async () => {
    const stats = getPaymentStats();
    const mostPopular = getMostPopularCheckoutLink();
    const allLinks = getAllCheckoutLinks();

    return {
      stats,
      mostPopular,
      totalLinks: allLinks.length,
      links: allLinks.map((link) => ({
        id: link.id,
        name: link.name,
        price: link.price,
        url: link.url,
      })),
    };
  }),
});
