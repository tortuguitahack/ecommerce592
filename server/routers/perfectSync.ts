import { publicProcedure, protectedProcedure, router } from "../_core/trpc";
import { PerfectSync } from "../integrations/perfectSync";
import { z } from "zod";

export const perfectSyncRouter = router({
  /**
   * Initialize sync system
   */
  initialize: protectedProcedure.mutation(async () => {
    await PerfectSync.initialize();
    return { success: true, message: "Sync system initialized" };
  }),

  /**
   * Queue a sync event
   */
  queueEvent: protectedProcedure
    .input(
      z.object({
        type: z.enum(["payment", "order", "product", "webhook"]),
        source: z.enum(["stripe", "n8n", "ollama", "internal"]),
        payload: z.unknown(),
      })
    )
    .mutation(async ({ input }) => {
      const eventType = input.type as "payment" | "order" | "product" | "webhook";
      const eventSource = input.source as "stripe" | "n8n" | "ollama" | "internal";

      await PerfectSync.queueEvent(
        eventType,
        eventSource,
        "pending",
        (input.payload || {}) as Record<string, any>
      );
      return { success: true, message: "Event queued for processing" };
    }),

  /**
   * Get sync statistics
   */
  getStatistics: publicProcedure.query(async () => {
    return await PerfectSync.getStatistics();
  }),

  /**
   * Force sync all pending events
   */
  forceSyncAll: protectedProcedure.mutation(async () => {
    return await PerfectSync.forceSyncAll();
  }),
});
