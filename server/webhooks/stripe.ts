/**
 * STRIPE WEBHOOK HANDLER
 * Procesa eventos de Stripe y actualiza la base de datos
 */

import { Request, Response } from 'express';
import type Stripe from 'stripe';
import * as db from '../db';

// Importar Stripe de forma segura
let stripe: any;
try {
  const StripeModule = require('stripe');
  stripe = new StripeModule(process.env.STRIPE_SECRET_KEY || 'sk_test_local', {
    apiVersion: '2024-04-10',
  });
} catch (e) {
  console.warn('Stripe module not available');
}

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_test_secret';

/**
 * Maneja eventos de webhook de Stripe
 */
export async function handleStripeWebhook(req: Request, res: Response) {
  const sig = req.headers['stripe-signature'] as string;

  let event: Stripe.Event;

  try {
    // Verificar firma del webhook
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Detectar eventos de prueba
  if (event.id.startsWith('evt_test_')) {
    console.log('[Webhook] Test event detected, returning verification response');
    return res.json({ verified: true });
  }

  console.log(`Processing Stripe event: ${event.type}`);

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        await handleCheckoutSessionCompleted(session);
        break;
      }

      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await handlePaymentIntentSucceeded(paymentIntent);
        break;
      }

      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await handlePaymentIntentFailed(paymentIntent);
        break;
      }

      case 'customer.subscription.created': {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionCreated(subscription);
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionUpdated(subscription);
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionDeleted(subscription);
        break;
      }

      case 'invoice.paid': {
        const invoice = event.data.object as Stripe.Invoice;
        await handleInvoicePaid(invoice);
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        await handleInvoicePaymentFailed(invoice);
        break;
      }

      case 'charge.refunded': {
        const charge = event.data.object as Stripe.Charge;
        await handleChargeRefunded(charge);
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (error: any) {
    console.error('Error processing webhook:', error);
    res.status(500).json({ error: error.message });
  }
}

/**
 * Maneja sesión de checkout completada
 */
async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
  console.log('Checkout session completed:', session.id);

  const userId = session.metadata?.user_id;
  const productId = session.metadata?.product_id;
  const amount = session.amount_total ? session.amount_total / 100 : 0;

  if (!userId) {
    console.warn('No user_id in session metadata');
    return;
  }

  // Registrar transacción
  await db.createTransaction({
    userId: parseInt(userId),
    productId,
    amount,
    currency: session.currency || 'usd',
    status: 'completed',
    stripePaymentIntentId: session.payment_intent?.toString(),
    description: `Checkout completado: ${session.metadata?.product_name || 'Producto'}`,
    metadata: {
      sessionId: session.id,
      customerId: session.customer?.toString(),
    },
  });

  console.log(`Transaction recorded for user ${userId}: $${amount}`);
}

/**
 * Maneja pago exitoso
 */
async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  console.log('Payment intent succeeded:', paymentIntent.id);

  const userId = paymentIntent.metadata?.user_id;
  const amount = paymentIntent.amount / 100;

  if (!userId) {
    console.warn('No user_id in payment intent metadata');
    return;
  }

  // Actualizar transacción
  await db.createTransaction({
    userId: parseInt(userId),
    amount,
    currency: paymentIntent.currency,
    status: 'completed',
    stripePaymentIntentId: paymentIntent.id,
    description: `Pago exitoso: ${paymentIntent.description || 'Transacción'}`,
    metadata: {
      paymentIntentId: paymentIntent.id,
      chargeId: paymentIntent.charges.data[0]?.id,
    },
  });
}

/**
 * Maneja pago fallido
 */
async function handlePaymentIntentFailed(paymentIntent: Stripe.PaymentIntent) {
  console.log('Payment intent failed:', paymentIntent.id);

  const userId = paymentIntent.metadata?.user_id;
  const amount = paymentIntent.amount / 100;

  if (!userId) {
    console.warn('No user_id in payment intent metadata');
    return;
  }

  // Registrar transacción fallida
  await db.createTransaction({
    userId: parseInt(userId),
    amount,
    currency: paymentIntent.currency,
    status: 'failed',
    stripePaymentIntentId: paymentIntent.id,
    description: `Pago fallido: ${paymentIntent.last_payment_error?.message || 'Error desconocido'}`,
    metadata: {
      paymentIntentId: paymentIntent.id,
      errorCode: paymentIntent.last_payment_error?.code,
    },
  });
}

/**
 * Maneja suscripción creada
 */
async function handleSubscriptionCreated(subscription: Stripe.Subscription) {
  console.log('Subscription created:', subscription.id);

  const userId = subscription.metadata?.user_id;

  if (!userId) {
    console.warn('No user_id in subscription metadata');
    return;
  }

  const plan = subscription.metadata?.plan || 'pro';
  const currentPeriodStart = new Date(subscription.current_period_start * 1000);
  const currentPeriodEnd = new Date(subscription.current_period_end * 1000);

  // Crear o actualizar suscripción
  await db.createOrUpdateSubscription({
    userId: parseInt(userId),
    plan: plan as any,
    status: 'active',
    stripeSubscriptionId: subscription.id,
    stripeCustomerId: subscription.customer?.toString(),
    currentPeriodStart,
    currentPeriodEnd,
  });

  console.log(`Subscription created for user ${userId}: ${subscription.id}`);
}

/**
 * Maneja suscripción actualizada
 */
async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
  console.log('Subscription updated:', subscription.id);

  const userId = subscription.metadata?.user_id;

  if (!userId) {
    console.warn('No user_id in subscription metadata');
    return;
  }

  const plan = subscription.metadata?.plan || 'pro';
  const currentPeriodStart = new Date(subscription.current_period_start * 1000);
  const currentPeriodEnd = new Date(subscription.current_period_end * 1000);

  // Actualizar suscripción
  await db.createOrUpdateSubscription({
    userId: parseInt(userId),
    plan: plan as any,
    status: subscription.status as any,
    stripeSubscriptionId: subscription.id,
    stripeCustomerId: subscription.customer?.toString(),
    currentPeriodStart,
    currentPeriodEnd,
  });
}

/**
 * Maneja suscripción cancelada
 */
async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  console.log('Subscription deleted:', subscription.id);

  const userId = subscription.metadata?.user_id;

  if (!userId) {
    console.warn('No user_id in subscription metadata');
    return;
  }

  // Actualizar estado a cancelado
  await db.createOrUpdateSubscription({
    userId: parseInt(userId),
    plan: 'free',
    status: 'canceled',
    stripeSubscriptionId: subscription.id,
  });

  console.log(`Subscription canceled for user ${userId}`);
}

/**
 * Maneja factura pagada
 */
async function handleInvoicePaid(invoice: Stripe.Invoice) {
  console.log('Invoice paid:', invoice.id);

  const customerId = invoice.customer?.toString();
  const amount = invoice.amount_paid / 100;

  console.log(`Invoice ${invoice.id} paid: $${amount}`);
}

/**
 * Maneja fallo de pago de factura
 */
async function handleInvoicePaymentFailed(invoice: Stripe.Invoice) {
  console.log('Invoice payment failed:', invoice.id);

  const customerId = invoice.customer?.toString();
  const amount = invoice.amount_due / 100;

  console.log(`Invoice ${invoice.id} payment failed: $${amount}`);
}

/**
 * Maneja reembolso
 */
async function handleChargeRefunded(charge: Stripe.Charge) {
  console.log('Charge refunded:', charge.id);

  const amount = charge.amount_refunded / 100;
  const description = charge.description || 'Reembolso';

  console.log(`Charge ${charge.id} refunded: $${amount} - ${description}`);
}

export default handleStripeWebhook;
