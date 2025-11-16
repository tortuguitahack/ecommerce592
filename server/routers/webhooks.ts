import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { webhookEvents, workflows, events } from "../../drizzle/schema";
import { eq, desc } from "drizzle-orm";

/**
 * Router para procedimientos relacionados con webhooks
 */
import { gte } from "drizzle-orm";

export const webhooksRouter = router({
  /**
   * Obtener eventos de webhook recientes
   */
  getRecentEvents: protectedProcedure
    .input(
      z.object({
        limit: z.number().default(50),
        source: z.enum(["stripe", "n8n", "make"]).optional(),
      })
    )
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (!db) return [];

        let query: any = db.select().from(webhookEvents);

        if (input.source) {
          query = query.where(eq(webhookEvents.source, input.source));
        }

        const events = await query
          .orderBy(desc(webhookEvents.createdAt))
          .limit(input.limit);

        return events.map((event: any) => ({
          ...event,
          payload:
            typeof event.payload === "string"
              ? JSON.parse(event.payload)
              : event.payload,
        }));
      } catch (error) {
        console.error("[Get Recent Events] Error:", error);
        return [];
      }
    }),

  /**
   * Obtener estadísticas de webhooks
   */
  getWebhookStats: protectedProcedure
    .input(
      z.object({
        timeRange: z.enum(["1h", "24h", "7d", "30d"]).default("24h"),
      })
    )
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (!db) return null;

        const now = new Date();
        let startDate = new Date();

        switch (input.timeRange) {
          case "1h":
            startDate.setHours(now.getHours() - 1);
            break;
          case "24h":
            startDate.setDate(now.getDate() - 1);
            break;
          case "7d":
            startDate.setDate(now.getDate() - 7);
            break;
          case "30d":
            startDate.setDate(now.getDate() - 30);
            break;
        }

        const allEvents = await db
          .select()
          .from(webhookEvents);

        const stats = {
          totalEvents: allEvents.length,
          processedEvents: allEvents.filter((e) => e.processed).length,
          failedEvents: allEvents.filter((e) => e.error).length,
          eventsBySource: {} as Record<string, number>,
          eventsByType: {} as Record<string, number>,
        };

        // Contar eventos por fuente y tipo
        allEvents.forEach((event) => {
          stats.eventsBySource[event.source] =
            (stats.eventsBySource[event.source] || 0) + 1;
          stats.eventsByType[event.eventType] =
            (stats.eventsByType[event.eventType] || 0) + 1;
        });

        return stats;
      } catch (error) {
        console.error("[Get Webhook Stats] Error:", error);
        return null;
      }
    }),

  /**
   * Obtener eventos de sistema recientes
   */
  getSystemEvents: protectedProcedure
    .input(
      z.object({
        limit: z.number().default(50),
        eventType: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (!db) return [];

        let query: any = db.select().from(events);

        if (input.eventType) {
          query = query.where(eq(events.eventType, input.eventType));
        }

        const systemEvents = await query
          .orderBy(desc(events.timestamp))
          .limit(input.limit);

        return systemEvents.map((event: any) => ({
          ...event,
          data:
            typeof event.data === "string"
              ? JSON.parse(event.data)
              : event.data,
        }));
      } catch (error) {
        console.error("[Get System Events] Error:", error);
        return [];
      }
    }),

  /**
   * Obtener métricas de workflows en tiempo real
   */
  getWorkflowMetrics: protectedProcedure
    .input(
      z.object({
        workflowId: z.number().optional(),
      })
    )
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (!db) return [];

        let query: any = db.select().from(workflows);

        if (input.workflowId) {
          query = query.where(eq(workflows.id, input.workflowId));
        }

        const workflowMetrics = await query.orderBy(desc(workflows.lastRun));

        return workflowMetrics.map((workflow: any) => ({
          id: workflow.id,
          name: workflow.name,
          type: workflow.type,
          status: workflow.status,
          totalEarnings: parseFloat(workflow.totalEarnings || "0"),
          executionCount: workflow.executionCount,
          errorCount: workflow.errorCount,
          averageExecutionTime: workflow.averageExecutionTime,
          lastRun: workflow.lastRun,
          nextRun: workflow.nextRun,
          successRate:
            workflow.executionCount > 0
              ? (((workflow.executionCount - workflow.errorCount) /
                  workflow.executionCount) *
                  100).toFixed(2)
              : "0",
        }));
      } catch (error) {
        console.error("[Get Workflow Metrics] Error:", error);
        return [];
      }
    }),

  /**
   * Registrar evento de sistema manualmente
   */
  registerSystemEvent: protectedProcedure
    .input(
      z.object({
        eventType: z.string(),
        workflowId: z.number().optional(),
        data: z.record(z.string(), z.any()),
        status: z.enum(["success", "failure", "pending"]).default("pending"),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        const db = await getDb();
        if (!db) {
          throw new Error("Database connection unavailable");
        }

        await db.insert(events).values({
          eventType: input.eventType,
          workflowId: input.workflowId,
          userId: ctx.user?.id,
          data: JSON.stringify(input.data),
          status: input.status,
          timestamp: new Date(),
        });

        return {
          success: true,
          message: "System event registered successfully",
        };
      } catch (error) {
        console.error("[Register System Event] Error:", error);
        throw error;
      }
    }),

  /**
   * Obtener detalles de un webhook event
   */
  getWebhookEventDetails: protectedProcedure
    .input(
      z.object({
        eventId: z.number(),
      })
    )
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (!db) return null;

        const event = await db
          .select()
          .from(webhookEvents)
          .where(eq(webhookEvents.id, input.eventId))
          .limit(1);

        if (event.length === 0) return null;

        return {
          ...event[0],
          payload:
            typeof event[0].payload === "string"
              ? JSON.parse(event[0].payload)
              : event[0].payload,
        };
      } catch (error) {
        console.error("[Get Webhook Event Details] Error:", error);
        return null;
      }
    }),

  /**
   * Retry de webhook event fallido
   */
  retryWebhookEvent: protectedProcedure
    .input(
      z.object({
        eventId: z.number(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const db = await getDb();
        if (!db) {
          throw new Error("Database connection unavailable");
        }

        // Marcar como no procesado para que se reintente
        await db
          .update(webhookEvents)
          .set({
            processed: false,
            error: null as any,
          })
          .where(eq(webhookEvents.id, input.eventId));

        return {
          success: true,
          message: "Webhook event marked for retry",
        };
      } catch (error) {
        console.error("[Retry Webhook Event] Error:", error);
        throw error;
      }
    }),
});
