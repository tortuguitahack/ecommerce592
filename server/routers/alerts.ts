import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "../_core/trpc";
import { getAlertService } from "../services/alertService";
import { getDb } from "../db";
import { alerts } from "../../drizzle/schema";
import { eq } from "drizzle-orm";

const alertService = getAlertService();

export const alertsRouter = router({
  /**
   * Obtener alertas no leídas
   */
  getUnread: protectedProcedure.query(async () => {
    return await alertService.getUnreadAlerts();
  }),

  /**
   * Obtener todas las alertas con paginación
   */
  getAll: protectedProcedure
    .input(
      z.object({
        limit: z.number().default(50),
        offset: z.number().default(0),
      })
    )
    .query(async ({ input }) => {
      return await alertService.getAllAlerts(input.limit, input.offset);
    }),

  /**
   * Marcar alerta como leída
   */
  markAsRead: protectedProcedure
    .input(z.object({ alertId: z.number() }))
    .mutation(async ({ input }) => {
      await alertService.markAlertAsRead(input.alertId);
      return { success: true };
    }),

  /**
   * Enviar alerta de prueba
   */
  sendTestAlert: protectedProcedure
    .input(
      z.object({
        type: z.string(),
        severity: z.enum(["low", "medium", "high", "critical"]),
        title: z.string(),
        message: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      await alertService.sendAlert({
        type: input.type,
        severity: input.severity,
        title: input.title,
        message: input.message,
      });
      return { success: true };
    }),

  /**
   * Obtener estadísticas de alertas
   */
  getStats: protectedProcedure.query(async () => {
    try {
      const db = await getDb();
      if (!db) return { total: 0, unread: 0, byType: {} };

      const allAlerts = await db.select().from(alerts);
      const unreadAlerts = allAlerts.filter((a) => !a.read);

      const byType: Record<string, number> = {};
      for (const alert of allAlerts) {
        byType[alert.type] = (byType[alert.type] || 0) + 1;
      }

      return {
        total: allAlerts.length,
        unread: unreadAlerts.length,
        byType,
      };
    } catch (error) {
      console.error("[alertsRouter] Error getting stats:", error);
      return { total: 0, unread: 0, byType: {} };
    }
  }),

  /**
   * Iniciar monitoreo de alertas
   */
  startMonitoring: publicProcedure.mutation(async () => {
    const interval = alertService.startMonitoring();
    return {
      success: true,
      message: "Monitoreo de alertas iniciado",
      interval: interval.toString(),
    };
  }),
});
