import { publicProcedure, router } from "../_core/trpc";
import { z } from "zod";
import { getDb } from "../db";
import { webhookEvents, orders, payments } from "../../drizzle/schema";
import { PerfectSync } from "../integrations/perfectSync";
import { eq } from "drizzle-orm";
import crypto from "crypto";

export const stripeWebhookRouter = router({
  /**
   * Handle Stripe webhook events
   */
  handleEvent: publicProcedure
    .input(
      z.object({
        id: z.string(),
        object: z.string(),
        api_version: z.string().optional(),
        created: z.number(),
        data: z.object({
          object: z.record(z.any()),
          previous_attributes: z.record(z.any()).optional(),
        }),
        livemode: z.boolean(),
        pending_webhooks: z.number(),
        request: z.object({
          id: z.string().nullable(),
          idempotency_key: z.string().nullable(),
        }).optional(),
        type: z.string(),
      }).passthrough()
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) {
        return { success: false, error: "Database unavailable" };
      }

      try {
        // Record webhook event
        await db.insert(webhookEvents).values({
          source: "stripe",
          eventId: input.id,
          eventType: input.type,
          payload: input,
          processed: false,
        });

        // Handle different event types
        switch (input.type) {
          case "payment_intent.succeeded":
            await handlePaymentIntentSucceeded(input, db);
            break;

          case "payment_intent.payment_failed":
            await handlePaymentIntentFailed(input, db);
            break;

          case "charge.refunded":
            await handleChargeRefunded(input, db);
            break;

          case "customer.subscription.updated":
            await handleSubscriptionUpdated(input, db);
            break;

          case "invoice.paid":
            await handleInvoicePaid(input, db);
            break;

          default:
            console.log(`[Stripe Webhook] Unhandled event type: ${input.type}`);
        }

        // Queue event for perfect sync
        await PerfectSync.queueEvent(
          "payment" as const,
          "stripe" as const,
          "pending" as const,
          {
            eventId: input.id,
            eventType: input.type,
            timestamp: new Date(input.created * 1000).toISOString(),
            data: input.data.object,
          }
        );

        // Mark webhook as processed
        await db
          .update(webhookEvents)
          .set({ processed: true })
          .where(eq(webhookEvents.eventId, input.id));

        return { success: true, eventId: input.id };
      } catch (error) {
        console.error("[Stripe Webhook] Error processing event:", error);
        return {
          success: false,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    }),

  /**
   * Verify webhook signature
   */
  verifySignature: publicProcedure
    .input(
      z.object({
        body: z.string(),
        signature: z.string(),
      })
    )
    .query(({ input }) => {
      const secret = process.env.STRIPE_WEBHOOK_SECRET || "";

      if (!secret) {
        return { valid: false, error: "Webhook secret not configured" };
      }

      try {
        const hash = crypto
          .createHmac("sha256", secret)
          .update(input.body)
          .digest("hex");

        const valid = `t=${Date.now()},v1=${hash}` === input.signature;

        return { valid };
      } catch (error) {
        return { valid: false, error: "Signature verification failed" };
      }
    }),

  /**
   * Get webhook statistics
   */
  getStatistics: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) {
      return {
        total: 0,
        processed: 0,
        failed: 0,
        lastEvent: null,
      };
    }

    const allEvents = await db.select().from(webhookEvents);

    return {
      total: allEvents.length,
      processed: allEvents.filter((e) => e.processed).length,
      failed: allEvents.filter((e) => !e.processed).length,
      lastEvent: allEvents.length > 0 ? allEvents[allEvents.length - 1].createdAt : null,
    };
  }),
});

/**
 * Handle payment_intent.succeeded event
 */
async function handlePaymentIntentSucceeded(
  event: any,
  db: any
): Promise<void> {
  const { id, amount, currency, customer, metadata } = event.data.object;

  console.log(`[Stripe Webhook] Payment succeeded: ${id}`);

  // Create or update order
  const orderId = metadata?.orderId || `order_${Date.now()}`;

  try {
    // Record payment
    await db.insert(payments).values({
      stripePaymentId: id,
      amount: (amount / 100).toString(), // Convert cents to dollars
      currency: currency.toUpperCase(),
      status: "completed",
      metadata: event.data.object,
    });

    // Trigger notification
    await notifyPaymentSuccess({
      paymentId: id,
      amount: amount / 100,
      currency: currency.toUpperCase(),
      customer,
      orderId,
    });
  } catch (error) {
    console.error("[Stripe Webhook] Error handling payment succeeded:", error);
  }
}

/**
 * Handle payment_intent.payment_failed event
 */
async function handlePaymentIntentFailed(event: any, db: any): Promise<void> {
  const { id, amount, currency, customer, last_payment_error } =
    event.data.object;

  console.log(`[Stripe Webhook] Payment failed: ${id}`);

  try {
    // Record failed payment
    await db.insert(payments).values({
      stripePaymentId: id,
      amount: (amount / 100).toString(),
      currency: currency.toUpperCase(),
      status: "failed",
      metadata: {
        ...event.data.object,
        errorMessage: last_payment_error?.message,
      },
    });

    // Trigger notification
    await notifyPaymentFailure({
      paymentId: id,
      amount: amount / 100,
      currency: currency.toUpperCase(),
      customer,
      error: last_payment_error?.message,
    });
  } catch (error) {
    console.error("[Stripe Webhook] Error handling payment failed:", error);
  }
}

/**
 * Handle charge.refunded event
 */
async function handleChargeRefunded(event: any, db: any): Promise<void> {
  const { id, amount, currency, metadata } = event.data.object;

  console.log(`[Stripe Webhook] Charge refunded: ${id}`);

  try {
    // Record refund
    await db.insert(payments).values({
      stripePaymentId: `refund_${id}`,
      amount: (amount / 100).toString(),
      currency: currency.toUpperCase(),
      status: "refunded",
      metadata: event.data.object,
    });

    // Trigger notification
    await notifyRefund({
      chargeId: id,
      amount: amount / 100,
      currency: currency.toUpperCase(),
    });
  } catch (error) {
    console.error("[Stripe Webhook] Error handling refund:", error);
  }
}

/**
 * Handle customer.subscription.updated event
 */
async function handleSubscriptionUpdated(event: any, db: any): Promise<void> {
  const { id, status, customer, current_period_end } = event.data.object;

  console.log(`[Stripe Webhook] Subscription updated: ${id}`);

  try {
    // Trigger notification
    await notifySubscriptionUpdate({
      subscriptionId: id,
      status,
      customer,
      renewalDate: new Date(current_period_end * 1000).toISOString(),
    });
  } catch (error) {
    console.error("[Stripe Webhook] Error handling subscription update:", error);
  }
}

/**
 * Handle invoice.paid event
 */
async function handleInvoicePaid(event: any, db: any): Promise<void> {
  const { id, amount_paid, currency, customer, lines } = event.data.object;

  console.log(`[Stripe Webhook] Invoice paid: ${id}`);

  try {
    // Record payment
    await db.insert(payments).values({
      stripePaymentId: id,
      amount: (amount_paid / 100).toString(),
      currency: currency.toUpperCase(),
      status: "completed",
      metadata: event.data.object,
    });

    // Trigger notification
    await notifyInvoicePaid({
      invoiceId: id,
      amount: amount_paid / 100,
      currency: currency.toUpperCase(),
      customer,
    });
  } catch (error) {
    console.error("[Stripe Webhook] Error handling invoice paid:", error);
  }
}

/**
 * Notify payment success
 */
async function notifyPaymentSuccess(data: Record<string, any>): Promise<void> {
  console.log("[Stripe Webhook] Notifying payment success:", data);

  // Trigger n8n workflow
  try {
    const n8nUrl = process.env.N8N_API_URL || "http://localhost:5678/api/v1";
    const n8nKey = process.env.N8N_API_KEY;

    if (!n8nKey) {
      console.warn("[Stripe Webhook] N8N API key not configured");
      return;
    }

    await fetch(`${n8nUrl}/webhooks/payment_success`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${n8nKey}`,
      },
      body: JSON.stringify(data),
    });
  } catch (error) {
    console.error("[Stripe Webhook] Error notifying payment success:", error);
  }
}

/**
 * Notify payment failure
 */
async function notifyPaymentFailure(data: Record<string, any>): Promise<void> {
  console.log("[Stripe Webhook] Notifying payment failure:", data);

  try {
    const n8nUrl = process.env.N8N_API_URL || "http://localhost:5678/api/v1";
    const n8nKey = process.env.N8N_API_KEY;

    if (!n8nKey) {
      console.warn("[Stripe Webhook] N8N API key not configured");
      return;
    }

    await fetch(`${n8nUrl}/webhooks/payment_failed`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${n8nKey}`,
      },
      body: JSON.stringify(data),
    });
  } catch (error) {
    console.error("[Stripe Webhook] Error notifying payment failure:", error);
  }
}

/**
 * Notify refund
 */
async function notifyRefund(data: Record<string, any>): Promise<void> {
  console.log("[Stripe Webhook] Notifying refund:", data);

  try {
    const n8nUrl = process.env.N8N_API_URL || "http://localhost:5678/api/v1";
    const n8nKey = process.env.N8N_API_KEY;

    if (!n8nKey) {
      console.warn("[Stripe Webhook] N8N API key not configured");
      return;
    }

    await fetch(`${n8nUrl}/webhooks/refund`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${n8nKey}`,
      },
      body: JSON.stringify(data),
    });
  } catch (error) {
    console.error("[Stripe Webhook] Error notifying refund:", error);
  }
}

/**
 * Notify subscription update
 */
async function notifySubscriptionUpdate(data: Record<string, any>): Promise<void> {
  console.log("[Stripe Webhook] Notifying subscription update:", data);

  try {
    const n8nUrl = process.env.N8N_API_URL || "http://localhost:5678/api/v1";
    const n8nKey = process.env.N8N_API_KEY;

    if (!n8nKey) {
      console.warn("[Stripe Webhook] N8N API key not configured");
      return;
    }

    await fetch(`${n8nUrl}/webhooks/subscription_updated`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${n8nKey}`,
      },
      body: JSON.stringify(data),
    });
  } catch (error) {
    console.error("[Stripe Webhook] Error notifying subscription update:", error);
  }
}

/**
 * Notify invoice paid
 */
async function notifyInvoicePaid(data: Record<string, any>): Promise<void> {
  console.log("[Stripe Webhook] Notifying invoice paid:", data);

  try {
    const n8nUrl = process.env.N8N_API_URL || "http://localhost:5678/api/v1";
    const n8nKey = process.env.N8N_API_KEY;

    if (!n8nKey) {
      console.warn("[Stripe Webhook] N8N API key not configured");
      return;
    }

    await fetch(`${n8nUrl}/webhooks/invoice_paid`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${n8nKey}`,
      },
      body: JSON.stringify(data),
    });
  } catch (error) {
    console.error("[Stripe Webhook] Error notifying invoice paid:", error);
  }
}
