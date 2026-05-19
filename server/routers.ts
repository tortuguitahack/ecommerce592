import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import * as db from "./db";
import { z } from "zod";
import { dashboardRouter } from "./routers/dashboard";
import { integrationsRouter } from "./routers/integrations";
import { amazonTrackingRouter } from "./routers/amazonTracking";
import { webhooksRouter } from "./routers/webhooks";
import { n8nSyncRouter } from "./routers/n8nSync";
import { n8nBidirectionalSyncRouter } from "./routers/n8nBidirectionalSync";
import { expertControlRouter } from "./routers/expertControl";
import { advancedPaymentRouter } from "./routers/advancedPayment";
import { n8nOllamaRouter } from "./routers/n8nOllama";
import { alertsRouter } from "./routers/alerts";
import { ecommerceRouter } from "./routers/ecommerce";
import { stripeCheckoutRouter } from "./routers/stripeCheckout";
import { catalogImportRouter } from "./routers/catalogImport";
import { perfectSyncRouter } from "./routers/perfectSync";
import { stripeWebhookRouter } from "./routers/stripeWebhook";
import { multiPaymentImportRouter } from "./routers/multiPaymentImport";
import { yinAITechYangRouter } from "./routers/yinAITechYang";
import { bidirectionalSyncRouter } from "./routers/bidirectionalSync";
import { databaseOptimizerRouter } from "./routers/databaseOptimizer";
import { exponentialMultiplierRouter } from "./routers/exponentialMultiplier";
import { leaderboardRouter } from "./routers/leaderboard";
import { purchaseWebhooksRouter } from "./routers/purchaseWebhooks";
import { stripeRouter } from "./routers/stripe";
import { analyticsRouter } from "./routers/analytics";

export const appRouter = router({
  system: systemRouter,
  webhooks: webhooksRouter,
  n8nSync: n8nSyncRouter,
  n8nBidirectionalSync: n8nBidirectionalSyncRouter,
  n8nOllama: n8nOllamaRouter,
  expert: expertControlRouter,
  advancedPayment: advancedPaymentRouter,
  alerts: alertsRouter,
  ecommerce: ecommerceRouter,
  stripeCheckout: stripeCheckoutRouter,
  catalogImport: catalogImportRouter,
  perfectSync: perfectSyncRouter,
  stripeWebhook: stripeWebhookRouter,
  multiPaymentImport: multiPaymentImportRouter,
  yinAITechYang: yinAITechYangRouter,
  bidirectionalSync: bidirectionalSyncRouter,
  databaseOptimizer: databaseOptimizerRouter,
  exponentialMultiplier: exponentialMultiplierRouter,
  leaderboard: leaderboardRouter,
  purchaseWebhooks: purchaseWebhooksRouter,
  stripe: stripeRouter,
  analytics: analyticsRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  /**
   * WORKFLOW PROCEDURES
   */
  workflows: router({
    list: publicProcedure.query(async () => {
      return await db.getWorkflows();
    }),

    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getWorkflowById(input.id);
      }),

    getByName: publicProcedure
      .input(z.object({ name: z.string() }))
      .query(async ({ input }) => {
        return await db.getWorkflowByName(input.name);
      }),

    updateStatus: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          status: z.enum(["idle", "running", "completed", "failed"]),
        })
      )
      .mutation(async ({ input }) => {
        return await db.updateWorkflowStatus(input.id, input.status);
      }),

    recordExecution: protectedProcedure
      .input(
        z.object({
          workflowId: z.number(),
          earnings: z.number(),
          executionTime: z.number(),
          success: z.boolean(),
        })
      )
      .mutation(async ({ input }) => {
        return await db.recordWorkflowExecution(
          input.workflowId,
          input.earnings,
          input.executionTime,
          input.success
        );
      }),

    getMetrics: publicProcedure
      .input(z.object({ workflowId: z.number(), limit: z.number().optional() }))
      .query(async ({ input }) => {
        return await db.getMetricsByWorkflowId(input.workflowId, input?.limit);
      }),
  }),

  /**
   * TRANSACTION PROCEDURES
   */
  transactions: router({
    create: protectedProcedure
      .input(
        z.object({
          workflowId: z.number().optional(),
          productId: z.string().optional(),
          amount: z.number(),
          currency: z.string().optional(),
          status: z.enum(["pending", "completed", "failed", "refunded"]).optional(),
          stripePaymentIntentId: z.string().optional(),
          description: z.string().optional(),
          metadata: z.record(z.string(), z.any()).optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        return await db.createTransaction({
          userId: ctx.user.id,
          ...input,
        });
      }),

    getByUserId: protectedProcedure
      .input(z.object({ limit: z.number().optional() }))
      .query(async ({ ctx, input }) => {
        return await db.getTransactionsByUserId(ctx.user.id, input.limit);
      }),

    getTotalEarnings: publicProcedure
      .input(
        z.object({
          startDate: z.date().optional(),
          endDate: z.date().optional(),
        })
      )
      .query(async ({ input }) => {
        return await db.getTotalEarnings(input.startDate, input.endDate);
      }),
  }),

  /**
   * SUBSCRIPTION PROCEDURES
   */
  subscriptions: router({
    getByUserId: protectedProcedure.query(async ({ ctx }) => {
      return await db.getSubscriptionByUserId(ctx.user.id);
    }),

    createOrUpdate: protectedProcedure
      .input(
        z.object({
          plan: z.enum([
            "free",
            "pro",
            "enterprise",
            "basic_membership",
            "pro_membership",
            "elite_membership",
          ]),
          status: z.enum(["active", "canceled", "past_due", "unpaid"]),
          stripeSubscriptionId: z.string().optional(),
          stripeCustomerId: z.string().optional(),
          currentPeriodStart: z.coerce.date().optional(),
          currentPeriodEnd: z.coerce.date().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        return await db.createOrUpdateSubscription({
          userId: ctx.user.id,
          ...input,
        });
      }),
  }),

  /**
   * API KEY PROCEDURES
   */
  apiKeys: router({
    create: protectedProcedure
      .input(z.object({ plan: z.enum(["free", "pro", "enterprise"]).optional() }))
      .mutation(async ({ input, ctx }) => {
        return await db.createApiKey(ctx.user.id, input.plan || "free");
      }),

    getByKey: publicProcedure
      .input(z.object({ key: z.string() }))
      .query(async ({ input }) => {
        return await db.getApiKeyByKey(input.key);
      }),

    incrementUsage: protectedProcedure
      .input(z.object({ keyId: z.number() }))
      .mutation(async ({ input }) => {
        return await db.incrementApiKeyUsage(input.keyId);
      }),
  }),

  /**
   * PRODUCT PROCEDURES
   */
  products: router({
    list: publicProcedure.query(async () => {
      return await db.getProducts();
    }),

    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getProductById(input.id);
      }),

    create: protectedProcedure
      .input(
        z.object({
          name: z.string(),
          description: z.string().optional(),
          price: z.number(),
          currency: z.string().optional(),
          category: z.string(),
          stripeProductId: z.string().optional(),
          stripePriceId: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        return await db.createProduct(input);
      }),

    updateSales: protectedProcedure
      .input(z.object({ productId: z.number(), amount: z.number() }))
      .mutation(async ({ input }) => {
        return await db.updateProductSales(input.productId, input.amount);
      }),
  }),

  /**
   * AFFILIATE PROCEDURES
   */
  affiliates: router({
    createCommission: protectedProcedure
      .input(
        z.object({
          affiliateProductId: z.string(),
          affiliateProductName: z.string(),
          commission: z.number(),
          commissionRate: z.number(),
          metadata: z.record(z.string(), z.any()).optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        return await db.createAffiliateCommission({
          userId: ctx.user.id,
          ...input,
        });
      }),

    getByUserId: protectedProcedure.query(async ({ ctx }) => {
      return await db.getAffiliateCommissionsByUserId(ctx.user.id, undefined);
    }),
  }),

  /**
   * EVENT PROCEDURES
   */
  events: router({
    create: protectedProcedure
      .input(
        z.object({
          eventType: z.string(),
          workflowId: z.number().optional(),
          data: z.record(z.string(), z.any()),
          status: z.enum(["success", "failure", "pending"]).optional(),
          errorMessage: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        return await db.createEvent({
          ...input,
          userId: ctx.user.id,
        });
      }),

    getByType: publicProcedure
      .input(z.object({ eventType: z.string(), limit: z.number().optional() }))
      .query(async ({ input }) => {
        return await db.getEventsByType(input.eventType, input?.limit);
      }),
  }),



  /**
   * DASHBOARD PROCEDURES
   */
  dashboard: dashboardRouter,
  integrations: integrationsRouter,

  /**
   * AMAZON TRACKING IDS PROCEDURES
   */
  amazonTracking: amazonTrackingRouter,
});

export type AppRouter = typeof appRouter;
