/**
 * ROUTER TRPC PARA SINCRONIZACIÓN CON N8N
 * Procedimientos para gestionar webhooks bidireccionales
 */

import { router, protectedProcedure, publicProcedure } from '../_core/trpc';
import { z } from 'zod';
import {
  registerN8nWebhook,
  processWorkflowExecutionEvent,
  getN8nWorkflowsStatus,
  getN8nWorkflowExecutions,
  triggerN8nWorkflow,
  updateN8nWorkflowStatus,
  syncN8nMetricsToDatabase,
} from '../integrations/n8nSync';

export const n8nSyncRouter = router({
  /**
   * Registrar webhook en n8n
   */
  registerWebhook: protectedProcedure
    .input(
      z.object({
        workflowId: z.string(),
        workflowName: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      return await registerN8nWebhook(input.workflowId, input.workflowName);
    }),

  /**
   * Procesar evento de webhook desde n8n
   */
  processEvent: publicProcedure
    .input(
      z.object({
        workflowId: z.string(),
        workflowName: z.string(),
        executionId: z.string(),
        status: z.enum(['success', 'failed', 'running']),
        duration: z.number(),
        timestamp: z.string(),
        data: z.record(z.string(), z.any()).optional(),
        earnings: z.number().optional(),
        conversions: z.number().optional(),
        clicks: z.number().optional(),
        error: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      return await processWorkflowExecutionEvent(input);
    }),

  /**
   * Obtener estado de todos los workflows en n8n
   */
  getWorkflows: protectedProcedure.query(async () => {
    return await getN8nWorkflowsStatus();
  }),

  /**
   * Obtener ejecuciones recientes de un workflow
   */
  getExecutions: protectedProcedure
    .input(
      z.object({
        workflowId: z.string(),
        limit: z.number().default(10),
      })
    )
    .query(async ({ input }) => {
      return await getN8nWorkflowExecutions(input.workflowId, input.limit);
    }),

  /**
   * Ejecutar workflow desde el Dashboard
   */
  triggerWorkflow: protectedProcedure
    .input(
      z.object({
        workflowId: z.string(),
        data: z.record(z.string(), z.any()).optional(),
      })
    )
    .mutation(async ({ input }) => {
      return await triggerN8nWorkflow(input.workflowId, input.data);
    }),

  /**
   * Actualizar estado de workflow (activar/desactivar)
   */
  updateWorkflowStatus: protectedProcedure
    .input(
      z.object({
        workflowId: z.string(),
        active: z.boolean(),
      })
    )
    .mutation(async ({ input }) => {
      return await updateN8nWorkflowStatus(input.workflowId, input.active);
    }),

  /**
   * Sincronizar todas las métricas de n8n a la BD
   */
  syncMetrics: protectedProcedure.mutation(async () => {
    return await syncN8nMetricsToDatabase();
  }),
});
