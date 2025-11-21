/**
 * ROUTER TRPC - INTEGRACIONES
 * Expone todas las integraciones en el Dashboard
 */

import { router, protectedProcedure } from "../_core/trpc";
import { z } from "zod";
import * as googleSheets from "../integrations/googleSheets";
import * as telegram from "../integrations/telegram";
import * as hotmart from "../integrations/hotmart";
import * as twitter from "../integrations/twitter";
import * as n8n from "../integrations/n8n";
import * as airtable from "../integrations/airtable";

export const integrationsRouter = router({
  // ===== GOOGLE SHEETS =====
  googleSheets: router({
    readSheet: protectedProcedure
      .input(z.object({ range: z.string() }))
      .query(async ({ input }) => {
        return await googleSheets.readGoogleSheet(input.range);
      }),

    syncWorkflows: protectedProcedure
      .input(z.array(z.record(z.string(), z.any())))
      .mutation(async ({ input }) => {
        await googleSheets.syncWorkflowMetrics(input);
        return { success: true, count: input.length };
      }),

    syncTransactions: protectedProcedure
      .input(z.array(z.record(z.string(), z.any())))
      .mutation(async ({ input }) => {
        await googleSheets.syncTransactions(input);
        return { success: true, count: input.length };
      }),
  }),

  // ===== TELEGRAM =====
  telegram: router({
    sendAlert: protectedProcedure
      .input(z.object({ message: z.string(), type: z.string().optional() }))
      .mutation(async ({ input }) => {
        await telegram.sendTelegramMessage(input.message);
        return { success: true };
      }),

    alertWorkflowSuccess: protectedProcedure
      .input(z.object({ workflowName: z.string(), earnings: z.number() }))
      .mutation(async ({ input }) => {
        await telegram.alertWorkflowSuccess(input.workflowName, input.earnings);
        return { success: true };
      }),

    alertDailyEarnings: protectedProcedure
      .input(z.object({ totalEarnings: z.number(), workflowCount: z.number() }))
      .mutation(async ({ input }) => {
        await telegram.alertDailyEarnings(input.totalEarnings, input.workflowCount);
        return { success: true };
      }),
  }),

  // ===== HOTMART =====
  hotmart: router({
    getSales: protectedProcedure
      .input(z.object({ startDate: z.string(), endDate: z.string() }))
      .query(async ({ input }) => {
        return await hotmart.getHotmartSales(input.startDate, input.endDate);
      }),

    getEarningsSummary: protectedProcedure
      .input(z.object({ days: z.number().optional() }))
      .query(async ({ input }) => {
        return await hotmart.getHotmartEarningsSummary(input.days || 30);
      }),

    getProducts: protectedProcedure.query(async () => {
      return await hotmart.getHotmartProducts();
    }),
  }),

  // ===== TWITTER/X =====
  twitter: router({
    postTweet: protectedProcedure
      .input(z.object({ text: z.string() }))
      .mutation(async ({ input }) => {
        return await twitter.postTweet(input.text);
      }),

    postDailySummary: protectedProcedure
      .input(z.object({ totalEarnings: z.number(), workflowCount: z.number() }))
      .mutation(async ({ input }) => {
        return await twitter.postDailySummary(input.totalEarnings, input.workflowCount);
      }),

    getMetrics: protectedProcedure.query(async () => {
        return await twitter.getTweetMetrics();
      }),
  }),

  // ===== N8N =====
  n8n: router({
    getWorkflows: protectedProcedure.query(async () => {
      return await n8n.getWorkflows();
    }),

    getStatistics: protectedProcedure.query(async () => {
      return await n8n.getWorkflowsStatistics();
    }),

    executeWorkflow: protectedProcedure
      .input(z.object({ workflowId: z.string(), data: z.record(z.string(), z.any()).optional() }))
      .mutation(async ({ input }) => {
        return await n8n.executeWorkflow(input.workflowId, input.data || {});
      }),

    getFailedExecutions: protectedProcedure
      .input(z.object({ limit: z.number().optional() }))
      .query(async ({ input }) => {
        return await n8n.getFailedExecutions(input.limit || 20);
      }),
  }),

  // ===== AIRTABLE =====
  airtable: router({
    getRecords: protectedProcedure
      .input(z.object({ tableName: z.string() }))
      .query(async ({ input }) => {
        return await airtable.getRecords(input.tableName);
      }),

    getSummary: protectedProcedure.query(async () => {
      return await airtable.getSummary();
    }),

    getTodayTransactions: protectedProcedure.query(async () => {
      return await airtable.getTodayTransactions();
    }),
  }),

  // ===== INTEGRACIÓN GENERAL =====
  status: protectedProcedure.query(async () => {
    return {
      googleSheets: { status: "connected" },
      telegram: { status: "connected" },
      hotmart: { status: "connected" },
      twitter: { status: "connected" },
      n8n: { status: "connected" },
      airtable: { status: "connected" },
      lastUpdated: new Date().toISOString(),
    };
  }),
});
