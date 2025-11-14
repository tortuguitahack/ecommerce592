import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const dashboardRouter = router({
  metrics: protectedProcedure.query(async ({ ctx }) => {
    return await db.getDashboardMetrics(ctx.user.id);
  }),

  chartData: protectedProcedure.query(async ({ ctx }) => {
    return await db.getChartData(ctx.user.id);
  }),

  transactions: protectedProcedure.query(async ({ ctx }) => {
    return await db.getTransactionsByUserId(ctx.user.id, 50);
  }),

  affiliateMetrics: protectedProcedure.query(async ({ ctx }) => {
    return await db.getAffiliateMetrics(ctx.user.id);
  }),

  transactionMetrics: protectedProcedure.query(async ({ ctx }) => {
    return await db.getTransactionMetrics(ctx.user.id);
  }),
});
