import { Request, Response } from "express";
import { getDb } from "../db";
import { workflows, webhookEvents, amazonTrackingIds } from "../../drizzle/schema";
import { eq } from "drizzle-orm";

/**
 * Tipos de eventos que pueden enviar los workflows de n8n
 */
export type N8nEventType =
  | "workflow.started"
  | "workflow.completed"
  | "workflow.failed"
  | "workflow.paused"
  | "workflow.resumed"
  | "amazon.click"
  | "amazon.conversion"
  | "amazon.earnings"
  | "stock.image.uploaded"
  | "stock.image.sold"
  | "notion.template.sold"
  | "audio.loop.sold"
  | "nft.minted"
  | "nft.sold"
  | "newsletter.subscriber"
  | "defi.yield.earned"
  | "affiliate.commission"
  | "api.call"
  | "membership.signup"
  | "membership.cancel";

/**
 * Estructura de evento de n8n
 */
export interface N8nWebhookPayload {
  workflowId: string;
  workflowName: string;
  eventType: N8nEventType;
  timestamp: string;
  executionId: string;
  status: "success" | "error" | "running";
  duration?: number;
  metrics?: {
    clicks?: number;
    conversions?: number;
    earnings?: number;
    revenue?: number;
    items?: number;
    [key: string]: any;
  };
  error?: {
    message: string;
    code?: string;
    details?: string;
  };
  data?: Record<string, any>;
}

/**
 * Handler para webhooks de n8n
 */
export async function handleN8nWebhook(req: Request, res: Response) {
  try {
    const payload: N8nWebhookPayload = req.body;

    // Validar payload
    if (!payload.workflowId || !payload.eventType || !payload.executionId) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields: workflowId, eventType, executionId",
      });
    }

    const db = await getDb();
    if (!db) {
      return res.status(503).json({
        success: false,
        error: "Database connection unavailable",
      });
    }

    // Registrar evento en la base de datos
    const eventId = await registerWebhookEvent(db, payload);

    // Actualizar métricas del workflow
    await updateWorkflowMetrics(db, payload);

    // Procesar eventos específicos
    await processWorkflowEvent(db, payload);

    res.status(200).json({
      success: true,
      eventId,
      message: `Event ${payload.eventType} registered successfully`,
    });
  } catch (error) {
    console.error("[N8n Webhook] Error:", error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Internal server error",
    });
  }
}

/**
 * Registrar evento en la tabla webhookEvents
 */
async function registerWebhookEvent(
  db: any,
  payload: N8nWebhookPayload
): Promise<number> {
  try {
    const result = await db.insert(webhookEvents).values({
      source: "n8n",
      eventId: payload.executionId,
      eventType: payload.eventType,
      payload: JSON.stringify(payload),
      processed: true,
      processedAt: new Date(payload.timestamp),
      createdAt: new Date(payload.timestamp),
    });

    return result.insertId || 0;
  } catch (error) {
    console.error("[Register Event] Error:", error);
    throw error;
  }
}

/**
 * Actualizar métricas del workflow
 */
async function updateWorkflowMetrics(
  db: any,
  payload: N8nWebhookPayload
): Promise<void> {
  try {
    const workflowRecords = await db
      .select()
      .from(workflows)
      .where(eq(workflows.name, payload.workflowName))
      .limit(1);

    if (workflowRecords.length === 0) {
      console.warn(`[Update Metrics] Workflow not found: ${payload.workflowName}`);
      return;
    }

    const workflowRecord = workflowRecords[0];
    const metrics = payload.metrics || {};

    // Actualizar contadores
    const updates: Record<string, any> = {
      lastExecutedAt: new Date(payload.timestamp),
      totalExecutions: (workflowRecord.totalExecutions || 0) + 1,
    };

    // Actualizar métricas específicas según el tipo de evento
    if (metrics.clicks) {
      updates.totalClicks = (workflowRecord.totalClicks || 0) + metrics.clicks;
    }

    if (metrics.conversions) {
      updates.totalConversions =
        (workflowRecord.totalConversions || 0) + metrics.conversions;
    }

    if (metrics.earnings) {
      updates.totalEarnings =
        parseFloat(workflowRecord.totalEarnings || "0") +
        parseFloat(metrics.earnings.toString());
    }

    if (metrics.revenue) {
      updates.totalEarnings =
        parseFloat(workflowRecord.totalEarnings || "0") +
        parseFloat(metrics.revenue.toString());
    }

    if (payload.status === "error") {
      updates.errorCount = (workflowRecord.errorCount || 0) + 1;
      updates.lastError = payload.error?.message;
    }

    // Calcular tasa de éxito
    if (updates.totalExecutions) {
      const successRate =
        ((updates.totalExecutions - (updates.errorCount || 0)) /
          updates.totalExecutions) *
        100;
      updates.successRate = parseFloat(successRate.toFixed(2));
    }

    // Actualizar workflow
    await db
      .update(workflows)
      .set(updates)
      .where(eq(workflows.id, workflowRecord.id));
  } catch (error) {
    console.error("[Update Metrics] Error:", error);
  }
}

/**
 * Procesar eventos específicos de workflows
 */
async function processWorkflowEvent(
  db: any,
  payload: N8nWebhookPayload
): Promise<void> {
  try {
    const { eventType, metrics, data } = payload;

    switch (eventType) {
      case "amazon.click":
      case "amazon.conversion":
      case "amazon.earnings":
        // Actualizar métricas de Amazon Affiliate
        if (data?.trackingId && metrics?.earnings) {
          await updateAmazonTrackingMetrics(db, data.trackingId, metrics);
        }
        break;

      case "stock.image.sold":
      case "notion.template.sold":
      case "audio.loop.sold":
      case "nft.sold":
        // Actualizar métricas de productos
        if (metrics?.revenue) {
          console.log(`[Process Event] Product sold: ${eventType}, Revenue: $${metrics.revenue}`);
        }
        break;

      case "membership.signup":
        // Registrar nueva suscripción
        if (data?.email) {
          console.log(`[Process Event] New membership signup: ${data.email}`);
        }
        break;

      case "defi.yield.earned":
        // Actualizar métricas de DeFi
        if (metrics?.earnings) {
          console.log(`[Process Event] DeFi yield earned: $${metrics.earnings}`);
        }
        break;

      case "api.call":
        // Registrar llamada a API
        if (data?.apiKey) {
          console.log(`[Process Event] API call registered`);
        }
        break;

      case "affiliate.commission":
        // Registrar comisión de afiliado
        if (metrics?.earnings) {
          console.log(`[Process Event] Affiliate commission: $${metrics.earnings}`);
        }
        break;

      default:
        console.log(`[Process Event] Event type: ${eventType}`);
    }
  } catch (error) {
    console.error("[Process Event] Error:", error);
  }
}

/**
 * Actualizar métricas de Amazon Tracking ID
 */
async function updateAmazonTrackingMetrics(
  db: any,
  trackingId: string,
  metrics: Record<string, any>
): Promise<void> {
  try {
    const trackingRecords = await db
      .select()
      .from(amazonTrackingIds)
      .where(eq(amazonTrackingIds.trackingId, trackingId))
      .limit(1);

    if (trackingRecords.length === 0) {
      console.warn(`[Amazon Metrics] Tracking ID not found: ${trackingId}`);
      return;
    }

    const trackingRecord = trackingRecords[0];
    const updates: Record<string, any> = {
      lastUsed: new Date(),
    };

    if (metrics.clicks) {
      updates.totalClicks =
        (trackingRecord.totalClicks || 0) + metrics.clicks;
    }

    if (metrics.conversions) {
      updates.totalConversions =
        (trackingRecord.totalConversions || 0) + metrics.conversions;
    }

    if (metrics.earnings) {
      updates.totalEarnings =
        parseFloat(trackingRecord.totalEarnings || "0") +
        parseFloat(metrics.earnings.toString());
    }

    // Calcular performance score
    if (updates.totalClicks && updates.totalConversions) {
      const conversionRate = updates.totalConversions / updates.totalClicks;
      const earnings = parseFloat(updates.totalEarnings || "0");
      updates.performanceScore = (conversionRate * earnings).toFixed(2);
    }

    await db
      .update(amazonTrackingIds)
      .set(updates)
      .where(eq(amazonTrackingIds.id, trackingRecord.id));
  } catch (error) {
    console.error("[Amazon Metrics] Error:", error);
  }
}
