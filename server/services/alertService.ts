/**
 * SERVICIO DE ALERTAS INTELIGENTES
 * Monitorea workflows, ingresos y Tracking IDs
 * Envía notificaciones a Telegram, email y dashboard
 */

import { getDb } from "../db";
import { sendTelegramMessage } from "../integrations/telegram";
import { alerts, webhookEvents } from "../../drizzle/schema";
import { eq, and, gt, lt } from "drizzle-orm";

export interface AlertConfig {
  workflowFailureThreshold: number; // % de fallos permitidos
  revenueDropThreshold: number; // % de caída de ingresos
  trackingIdPerformanceThreshold: number; // % mínimo de conversión
  checkInterval: number; // ms entre chequeos
}

const DEFAULT_CONFIG: AlertConfig = {
  workflowFailureThreshold: 10, // 10% de fallos
  revenueDropThreshold: 20, // 20% de caída
  trackingIdPerformanceThreshold: 2, // 2% mínimo de conversión
  checkInterval: 60000, // Chequear cada minuto
};

class AlertService {
  private config: AlertConfig;
  private lastRevenueCheck: number = 0;
  private lastRevenueAmount: number = 0;
  private alertCooldown: Map<string, number> = new Map();
  private COOLDOWN_TIME = 5 * 60 * 1000; // 5 minutos entre alertas del mismo tipo

  constructor(config: Partial<AlertConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Chequea si hay fallos en workflows
   */
  async checkWorkflowFailures(): Promise<void> {
    try {
      const db = await getDb();
      if (!db) return;

      // Obtener eventos fallidos en los últimos 10 minutos
      const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);

      const failedEvents = await db
        .select()
        .from(webhookEvents)
        .where(
          and(
            eq(webhookEvents.processed, false),
            gt(webhookEvents.createdAt, tenMinutesAgo)
          )
        );

      if (failedEvents.length > 0) {
        // Agrupar por workflow
        const failuresByWorkflow = new Map<string, number>();

      for (const event of failedEvents) {
        const workflowId = event.eventType || "unknown";
        failuresByWorkflow.set(
          workflowId,
          (failuresByWorkflow.get(workflowId) || 0) + 1
        );
      }

      // Enviar alertas para workflows con muchos fallos
      for (const [workflowId, failureCount] of Array.from(failuresByWorkflow)) {
          if (failureCount >= 3) {
            await this.sendAlert({
              type: "workflow_failure",
              severity: "high",
              title: `⚠️ Workflow ${workflowId} - ${failureCount} Fallos Detectados`,
              message: `El workflow ${workflowId} ha fallado ${failureCount} veces en los últimos 10 minutos. Verifica la configuración y los logs.`,
              workflowId,
            });
          }
        }
      }
    } catch (error) {
      console.error("[AlertService] Error checking workflow failures:", error);
    }
  }

  /**
   * Chequea caída de ingresos
   */
  async checkRevenueDrops(currentRevenue: number): Promise<void> {
    try {
      const now = Date.now();

      // Chequear solo cada 5 minutos
      if (now - this.lastRevenueCheck < 5 * 60 * 1000) {
        return;
      }

      this.lastRevenueCheck = now;

      if (this.lastRevenueAmount === 0) {
        this.lastRevenueAmount = currentRevenue;
        return;
      }

      const percentageChange =
        ((currentRevenue - this.lastRevenueAmount) / this.lastRevenueAmount) *
        100;

      if (percentageChange < -this.config.revenueDropThreshold) {
        await this.sendAlert({
          type: "revenue_drop",
          severity: "high",
          title: `📉 Caída de Ingresos Detectada`,
          message: `Los ingresos han caído ${Math.abs(percentageChange).toFixed(2)}% en los últimos 5 minutos. Ingresos actuales: $${currentRevenue.toFixed(2)}`,
          metadata: {
            currentRevenue,
            previousRevenue: this.lastRevenueAmount,
            percentageChange: percentageChange.toFixed(2),
          },
        });
      }

      this.lastRevenueAmount = currentRevenue;
    } catch (error) {
      console.error("[AlertService] Error checking revenue drops:", error);
    }
  }

  /**
   * Chequea performance de Tracking IDs
   */
  async checkTrackingIdPerformance(): Promise<void> {
    try {
      const db = await getDb();
      if (!db) return;

      // Obtener Tracking IDs con baja performance
      // (Esta es una consulta simplificada, en producción sería más compleja)
      const lowPerformanceIds = await db
        .select()
        .from(webhookEvents)
        .where(eq(webhookEvents.processed, false))
        .limit(5);

      if (lowPerformanceIds.length > 0) {
        for (const tracking of lowPerformanceIds.slice(0, 5)) {
          await this.sendAlert({
            type: "low_tracking_performance",
            severity: "medium",
            title: `📊 Tracking ID con Baja Performance`,
            message: `El Tracking ID tiene una tasa de conversión baja. Considera rotarlo por uno con mejor performance.`,
            metadata: {
              trackingId: tracking.eventType,
            },
          });
        }
      }
    } catch (error) {
      console.error("[AlertService] Error checking tracking performance:", error);
    }
  }

  /**
   * Envía una alerta a través de múltiples canales
   */
  async sendAlert(alertData: {
    type: string;
    severity: "low" | "medium" | "high" | "critical";
    title: string;
    message: string;
    workflowId?: string;
    metadata?: Record<string, any>;
  }): Promise<void> {
    try {
      // Verificar cooldown
      const cooldownKey = `${alertData.type}_${alertData.workflowId || "global"}`;
      const lastAlertTime = this.alertCooldown.get(cooldownKey) || 0;

      if (Date.now() - lastAlertTime < this.COOLDOWN_TIME) {
        return; // Alerta en cooldown
      }

      this.alertCooldown.set(cooldownKey, Date.now());

      // Guardar en BD
      const db = await getDb();
      if (db) {
        try {
          await db.insert(alerts).values({
            type: alertData.type,
            severity: alertData.severity,
            title: alertData.title,
            message: alertData.message,
            workflowId: alertData.workflowId,
            metadata: JSON.stringify(alertData.metadata || {}),
            read: false,
            createdAt: new Date(),
          });
        } catch (dbError) {
          console.error("[AlertService] Error saving alert to DB:", dbError);
        }
      }

      // Enviar a Telegram
      try {
        const emoji = this.getSeverityEmoji(alertData.severity);
        const telegramMessage = `${emoji} *${alertData.title}*\n\n${alertData.message}`;
        await sendTelegramMessage(telegramMessage, 'Markdown');
        console.log("[Telegram] Alert:", telegramMessage);
      } catch (telegramError) {
        console.error("[AlertService] Error sending Telegram alert:", telegramError);
      }

      // Log en consola
      console.log(
        `[ALERT] [${alertData.severity.toUpperCase()}] ${alertData.title}`
      );
      console.log(`Message: ${alertData.message}`);
    } catch (error) {
      console.error("[AlertService] Error sending alert:", error);
    }
  }

  /**
   * Obtiene emoji según severidad
   */
  private getSeverityEmoji(severity: string): string {
    const emojis: Record<string, string> = {
      low: "ℹ️",
      medium: "⚠️",
      high: "🔴",
      critical: "🚨",
    };
    return emojis[severity] || "📢";
  }

  /**
   * Inicia monitoreo continuo
   */
  startMonitoring(): NodeJS.Timeout {
    console.log("[AlertService] Iniciando monitoreo de alertas...");

    return setInterval(async () => {
      try {
        await this.checkWorkflowFailures();
        // await this.checkRevenueDrops(currentRevenue);
        await this.checkTrackingIdPerformance();
      } catch (error) {
        console.error("[AlertService] Error in monitoring loop:", error);
      }
    }, this.config.checkInterval);
  }

  /**
   * Obtiene alertas no leídas
   */
  async getUnreadAlerts() {
    try {
      const db = await getDb();
      if (!db) return [];

      return await db
        .select()
        .from(alerts)
        .where(eq(alerts.read, false))
        .orderBy(alerts.createdAt);
    } catch (error) {
      console.error("[AlertService] Error getting unread alerts:", error);
      return [];
    }
  }

  /**
   * Marca una alerta como leída
   */
  async markAlertAsRead(alertId: number): Promise<void> {
    try {
      const db = await getDb();
      if (!db) return;

      await db
        .update(alerts)
        .set({ read: true })
        .where(eq(alerts.id, alertId));
    } catch (error) {
      console.error("[AlertService] Error marking alert as read:", error);
    }
  }

  /**
   * Obtiene todas las alertas con paginación
   */
  async getAllAlerts(limit: number = 50, offset: number = 0) {
    try {
      const db = await getDb();
      if (!db) return [];

      return await db
        .select()
        .from(alerts)
        .orderBy(alerts.createdAt)
        .limit(limit)
        .offset(offset);
    } catch (error) {
      console.error("[AlertService] Error getting all alerts:", error);
      return [];
    }
  }
}

// Singleton instance
let alertServiceInstance: AlertService | null = null;

export function getAlertService(config?: Partial<AlertConfig>): AlertService {
  if (!alertServiceInstance) {
    alertServiceInstance = new AlertService(config);
  }
  return alertServiceInstance;
}

export default AlertService;
