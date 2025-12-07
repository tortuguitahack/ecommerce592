import { router, protectedProcedure } from '../_core/trpc';
import { z } from 'zod';
import { advancedPaymentProcessor } from '../integrations/advancedPaymentProcessor';

export const advancedPaymentRouter = router({
  initialize: protectedProcedure.mutation(async () => {
    await advancedPaymentProcessor.initialize();
    return { success: true, message: 'Procesador de pagos inicializado' };
  }),

  processCardPayment: protectedProcedure
    .input(
      z.object({
        amount: z.number().positive(),
        currency: z.string().default('USD'),
        cardNumber: z.string().min(13),
        cardHolder: z.string(),
        expiryMonth: z.number().int().min(1).max(12),
        expiryYear: z.number().int().min(2024),
        cvv: z.string().min(3).max(4),
        cardType: z.enum(['credit', 'debit']),
        description: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const payment = await advancedPaymentProcessor.processCardPayment(
        input.amount,
        input.currency,
        {
          cardNumber: input.cardNumber,
          cardHolder: input.cardHolder,
          expiryMonth: input.expiryMonth,
          expiryYear: input.expiryYear,
          cvv: input.cvv,
          cardType: input.cardType,
        },
        input.description
      );

      return payment;
    }),

  generateQRPayment: protectedProcedure
    .input(
      z.object({
        amount: z.number().positive(),
        currency: z.string().default('USD'),
        recipientName: z.string(),
        description: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const result = await advancedPaymentProcessor.generateQRPayment(
        input.amount,
        input.currency,
        input.recipientName,
        input.description
      );

      return result;
    }),

  createPaymentLink: protectedProcedure
    .input(
      z.object({
        amount: z.number().positive(),
        currency: z.string().default('USD'),
        recipientName: z.string(),
        description: z.string().optional(),
        expirationHours: z.number().int().min(1).max(720).default(24),
      })
    )
    .mutation(({ input }) => {
      const link = advancedPaymentProcessor.createPaymentLink(
        input.amount,
        input.currency,
        input.recipientName,
        input.description,
        input.expirationHours
      );

      return link;
    }),

  processQRPayment: protectedProcedure
    .input(
      z.object({
        paymentId: z.string(),
        cardNumber: z.string().min(13),
        cardHolder: z.string(),
        expiryMonth: z.number().int().min(1).max(12),
        expiryYear: z.number().int().min(2024),
        cvv: z.string().min(3).max(4),
        cardType: z.enum(['credit', 'debit']),
      })
    )
    .mutation(async ({ input }) => {
      const payment = await advancedPaymentProcessor.processQRPayment(
        input.paymentId,
        {
          cardNumber: input.cardNumber,
          cardHolder: input.cardHolder,
          expiryMonth: input.expiryMonth,
          expiryYear: input.expiryYear,
          cvv: input.cvv,
          cardType: input.cardType,
        }
      );

      return payment;
    }),

  processPaymentLink: protectedProcedure
    .input(
      z.object({
        linkId: z.string(),
        cardNumber: z.string().min(13),
        cardHolder: z.string(),
        expiryMonth: z.number().int().min(1).max(12),
        expiryYear: z.number().int().min(2024),
        cvv: z.string().min(3).max(4),
        cardType: z.enum(['credit', 'debit']),
      })
    )
    .mutation(async ({ input }) => {
      const payment = await advancedPaymentProcessor.processPaymentLink(
        input.linkId,
        {
          cardNumber: input.cardNumber,
          cardHolder: input.cardHolder,
          expiryMonth: input.expiryMonth,
          expiryYear: input.expiryYear,
          cvv: input.cvv,
          cardType: input.cardType,
        }
      );

      return payment;
    }),

  getPayment: protectedProcedure
    .input(z.object({ paymentId: z.string() }))
    .query(({ input }) => {
      const payment = advancedPaymentProcessor.getPayment(input.paymentId);
      return payment || { error: 'Pago no encontrado' };
    }),

  getPaymentHistory: protectedProcedure
    .input(z.object({ limit: z.number().int().min(1).max(100).default(10) }))
    .query(({ input }) => {
      return advancedPaymentProcessor.getPaymentHistory(input.limit);
    }),

  getPaymentLink: protectedProcedure
    .input(z.object({ linkId: z.string() }))
    .query(({ input }) => {
      const link = advancedPaymentProcessor.getPaymentLink(input.linkId);
      return link || { error: 'Link no encontrado' };
    }),

  getActivePaymentLinks: protectedProcedure.query(() => {
    return advancedPaymentProcessor.getActivePaymentLinks();
  }),

  getPaymentStats: protectedProcedure.query(() => {
    return advancedPaymentProcessor.getPaymentStats();
  }),

  processNotifications: protectedProcedure.mutation(async () => {
    const processed = await advancedPaymentProcessor.processNotificationQueue();
    return {
      success: true,
      processed,
      message: `${processed} notificaciones procesadas`,
    };
  }),

  cancelPayment: protectedProcedure
    .input(z.object({ paymentId: z.string() }))
    .mutation(({ input }) => {
      const success = advancedPaymentProcessor.cancelPayment(input.paymentId);
      return {
        success,
        message: success ? 'Pago cancelado' : 'No se pudo cancelar el pago',
      };
    }),

  refundPayment: protectedProcedure
    .input(z.object({ paymentId: z.string() }))
    .mutation(({ input }) => {
      const success = advancedPaymentProcessor.refundPayment(input.paymentId);
      return {
        success,
        message: success ? 'Reembolso procesado' : 'No se pudo procesar el reembolso',
      };
    }),
});
