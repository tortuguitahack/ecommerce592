import express, { Express, Request, Response } from "express";
import { handleN8nWebhook } from "./n8n-handler";
import handleStripeWebhook from "./stripe";

/**
 * Registrar rutas de webhooks en Express
 */
export function registerWebhookRoutes(app: Express) {
  /**
   * Webhook para eventos de n8n
   * POST /api/webhooks/n8n
   */
  app.post("/api/webhooks/n8n", async (req: Request, res: Response) => {
    try {
      // Validar que el payload sea JSON
      if (!req.is("application/json")) {
        return res.status(400).json({
          success: false,
          error: "Content-Type must be application/json",
        });
      }

      // Llamar al handler de n8n
      await handleN8nWebhook(req, res);
    } catch (error) {
      console.error("[Webhook Route] Error:", error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
      });
    }
  });

  /**
   * Webhook para eventos de Stripe
   * POST /api/webhooks/stripe
   * Nota: Debe estar antes de express.json() para verificar firma
   */
  app.post(
    "/api/webhooks/stripe",
    express.raw({ type: "application/json" }),
    async (req: Request, res: Response) => {
      try {
        await handleStripeWebhook(req, res);
      } catch (error) {
        console.error("[Stripe Webhook] Error:", error);
        res.status(500).json({
          success: false,
          error: error instanceof Error ? error.message : "Internal server error",
        });
      }
    }
  );

  /**
   * Webhook para eventos de Make
   * POST /api/webhooks/make
   */
  app.post("/api/webhooks/make", async (req: Request, res: Response) => {
    try {
      // TODO: Implementar handler de Make
      res.status(200).json({
        success: true,
        message: "Make webhook received (not implemented yet)",
      });
    } catch (error) {
      console.error("[Make Webhook] Error:", error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
      });
    }
  });

  /**
   * Health check para webhooks
   * GET /api/webhooks/health
   */
  app.get("/api/webhooks/health", (req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      message: "Webhook service is healthy",
      timestamp: new Date().toISOString(),
    });
  });

  console.log("[Webhooks] Routes registered successfully");
  console.log("[Webhooks] Stripe webhook endpoint: POST /api/webhooks/stripe");
}
