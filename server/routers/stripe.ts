/**
 * STRIPE ROUTER - Procedimientos tRPC para pagos
 * Integración local de Stripe con variables de entorno
 */

import { z } from 'zod';
import { publicProcedure, protectedProcedure, router } from '../_core/trpc';
import Stripe from 'stripe';

// Inicializar Stripe con clave local
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_local', {
  apiVersion: '2024-04-10',
});

/**
 * Schema para crear sesión de checkout
 */
const createCheckoutSessionSchema = z.object({
  productId: z.string(),
  productName: z.string(),
  amount: z.number().positive(),
  currency: z.string().default('usd'),
  quantity: z.number().int().positive().default(1),
  successUrl: z.string().url(),
  cancelUrl: z.string().url(),
});

/**
 * Schema para crear suscripción
 */
const createSubscriptionSchema = z.object({
  priceId: z.string(),
  planName: z.string(),
  amount: z.number().positive(),
  interval: z.enum(['month', 'year']),
  successUrl: z.string().url(),
  cancelUrl: z.string().url(),
});

/**
 * Schema para webhook
 */
const webhookSchema = z.object({
  type: z.string(),
  data: z.record(z.any()),
});

export const stripeRouter = router({
  /**
   * Crear sesión de checkout para pago único
   */
  createCheckoutSession: publicProcedure
    .input(createCheckoutSessionSchema)
    .mutation(async ({ input }: any) => {
      try {
        const session = await stripe.checkout.sessions.create({
          payment_method_types: ['card'],
          line_items: [
            {
              price_data: {
                currency: input.currency,
                product_data: {
                  name: input.productName,
                  description: `Producto: ${input.productName}`,
                  images: ['https://via.placeholder.com/300x300?text=' + encodeURIComponent(input.productName)],
                },
                unit_amount: Math.round(input.amount * 100), // Convertir a centavos
              },
              quantity: input.quantity,
            },
          ],
          mode: 'payment',
          success_url: input.successUrl,
          cancel_url: input.cancelUrl,
          metadata: {
            productId: input.productId,
            productName: input.productName,
          },
        });

        return {
          success: true,
          sessionId: session.id,
          url: session.url,
          message: 'Sesión de checkout creada exitosamente',
        };
      } catch (error: any) {
        console.error('Error creando sesión de checkout:', error.message);
        return {
          success: false,
          error: error.message,
          message: 'Error al crear la sesión de pago',
        };
      }
    }),

  /**
   * Crear sesión de suscripción
   */
  createSubscriptionSession: publicProcedure
    .input(createSubscriptionSchema)
    .mutation(async ({ input }: any) => {
      try {
        const session = await stripe.checkout.sessions.create({
          payment_method_types: ['card'],
          line_items: [
            {
              price_data: {
                currency: 'usd',
                product_data: {
                  name: input.planName,
                  description: `Plan ${input.interval === 'month' ? 'Mensual' : 'Anual'}: ${input.planName}`,
                },
                unit_amount: Math.round(input.amount * 100),
                recurring: {
                  interval: input.interval,
                  interval_count: 1,
                },
              },
              quantity: 1,
            },
          ],
          mode: 'subscription',
          success_url: input.successUrl,
          cancel_url: input.cancelUrl,
          metadata: {
            planName: input.planName,
            interval: input.interval,
          },
        });

        return {
          success: true,
          sessionId: session.id,
          url: session.url,
          message: 'Sesión de suscripción creada exitosamente',
        };
      } catch (error: any) {
        console.error('Error creando sesión de suscripción:', error.message);
        return {
          success: false,
          error: error.message,
          message: 'Error al crear la suscripción',
        };
      }
    }),

  /**
   * Obtener detalles de sesión de checkout
   */
  getCheckoutSession: publicProcedure
    .input(z.object({ sessionId: z.string() }))
    .query(async ({ input }) => {
      try {
        const session = await stripe.checkout.sessions.retrieve(input.sessionId);

        return {
          success: true,
          session: {
            id: session.id,
            status: session.payment_status,
            amount: session.amount_total ? session.amount_total / 100 : 0,
            currency: session.currency,
            customerEmail: session.customer_email,
            paymentIntent: session.payment_intent,
            metadata: session.metadata,
          },
          message: 'Sesión recuperada exitosamente',
        };
      } catch (error: any) {
        console.error('Error obteniendo sesión:', error.message);
        return {
          success: false,
          error: error.message,
          message: 'Error al obtener la sesión',
        };
      }
    }),

  /**
   * Obtener historial de pagos del usuario
   */
  getPaymentHistory: protectedProcedure.query(async ({ ctx }) => {
    try {
      const charges = await stripe.charges.list({
        limit: 10,
      });

      return {
        success: true,
        payments: charges.data.map((charge) => ({
          id: charge.id,
          amount: charge.amount / 100,
          currency: charge.currency,
          status: charge.status,
          date: new Date(charge.created * 1000).toISOString(),
          description: charge.description,
          receiptUrl: charge.receipt_url,
        })),
        message: 'Historial de pagos obtenido',
      };
    } catch (error: any) {
      console.error('Error obteniendo historial:', error.message);
      return {
        success: false,
        error: error.message,
        message: 'Error al obtener el historial de pagos',
      };
    }
  }),

  /**
   * Crear cliente de Stripe
   */
  createCustomer: protectedProcedure
    .input(
      z.object({
        email: z.string().email(),
        name: z.string().optional(),
        metadata: z.record(z.string()).optional(),
      }),
    )
    .mutation(async ({ input }) => {
      try {
        const customer = await stripe.customers.create({
          email: input.email,
          name: input.name,
          metadata: input.metadata,
        });

        return {
          success: true,
          customerId: customer.id,
          message: 'Cliente de Stripe creado exitosamente',
        };
      } catch (error: any) {
        console.error('Error creando cliente:', error.message);
        return {
          success: false,
          error: error.message,
          message: 'Error al crear el cliente',
        };
      }
    }),

  /**
   * Obtener métodos de pago del cliente
   */
  getPaymentMethods: protectedProcedure
    .input(z.object({ customerId: z.string() }))
    .query(async ({ input }) => {
      try {
        const paymentMethods = await stripe.paymentMethods.list({
          customer: input.customerId,
          type: 'card',
        });

        return {
          success: true,
          paymentMethods: paymentMethods.data.map((pm: Stripe.PaymentMethod) => ({
            id: pm.id,
            brand: pm.card?.brand,
            last4: pm.card?.last4,
            expMonth: pm.card?.exp_month,
            expYear: pm.card?.exp_year,
          })),
          message: 'Métodos de pago obtenidos',
        };
      } catch (error: any) {
        console.error('Error obteniendo métodos de pago:', error.message);
        return {
          success: false,
          error: error.message,
          message: 'Error al obtener métodos de pago',
        };
      }
    }),

  /**
   * Procesar pago directo
   */
  processPayment: protectedProcedure
    .input(
      z.object({
        amount: z.number().positive(),
        currency: z.string().default('usd'),
        paymentMethodId: z.string(),
        description: z.string().optional(),
        metadata: z.record(z.string()).optional(),
      }),
    )
    .mutation(async ({ input, ctx }: any) => {
      try {
        const paymentIntent = await stripe.paymentIntents.create({
          amount: Math.round(input.amount * 100),
          currency: input.currency,
          payment_method: input.paymentMethodId,
          confirm: true,
          description: input.description,
          metadata: {
            userId: ctx.user.id.toString(),
            ...input.metadata,
          },
        });

        return {
          success: paymentIntent.status === 'succeeded',
          paymentIntentId: paymentIntent.id,
          status: paymentIntent.status,
          amount: paymentIntent.amount / 100,
          message: paymentIntent.status === 'succeeded' ? 'Pago procesado exitosamente' : 'Pago pendiente',
        };
      } catch (error: any) {
        console.error('Error procesando pago:', error.message);
        return {
          success: false,
          error: error.message,
          message: 'Error al procesar el pago',
        };
      }
    }),

  /**
   * Obtener estado de pago
   */
  getPaymentStatus: publicProcedure
    .input(z.object({ paymentIntentId: z.string() }))
    .query(async ({ input }) => {
      try {
        const paymentIntent = await stripe.paymentIntents.retrieve(input.paymentIntentId);

        return {
          success: true,
          status: paymentIntent.status,
          amount: paymentIntent.amount / 100,
          currency: paymentIntent.currency,
          clientSecret: paymentIntent.client_secret,
          message: 'Estado de pago obtenido',
        };
      } catch (error: any) {
        console.error('Error obteniendo estado:', error.message);
        return {
          success: false,
          error: error.message,
          message: 'Error al obtener el estado del pago',
        };
      }
    }),

  /**
   * Obtener configuración de Stripe
   */
  getConfig: publicProcedure.query(async () => {
    return {
      publishableKey: process.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_local',
      testMode: !process.env.STRIPE_SECRET_KEY?.startsWith('sk_live'),
      message: 'Configuración de Stripe obtenida',
    };
  }),
});
