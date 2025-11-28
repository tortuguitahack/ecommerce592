/**
 * ROUTER TRPC PARA SINCRONIZACIÓN BIDIRECCIONAL CON N8N
 */

import { router, protectedProcedure } from '../_core/trpc';
import { z } from 'zod';
import { n8nBidirectionalSync } from '../integrations/n8nBidirectionalSync';

export const n8nBidirectionalSyncRouter = router({
  /**
   * Iniciar sincronización bidireccional completa
   */
  startSync: protectedProcedure.mutation(async () => {
    return await n8nBidirectionalSync.startBidirectionalSync();
  }),

  /**
   * Procesar evento en tiempo real desde n8n
   */
  processRealtimeEvent: protectedProcedure
    .input(
      z.object({
        workflowId: z.string(),
        executionId: z.string(),
        status: z.enum(['success', 'failed', 'running']),
        data: z.record(z.string(), z.any()).optional(),
        earnings: z.number().optional(),
        conversions: z.number().optional(),
        clicks: z.number().optional(),
      })
    )
    .mutation(async ({ input }) => {
      await n8nBidirectionalSync.processRealtimeEvent(input);
      return { success: true, message: 'Evento procesado' };
    }),

  /**
   * Ejecutar workflow desde el dashboard
   */
  executeWorkflow: protectedProcedure
    .input(
      z.object({
        workflowId: z.string(),
        data: z.record(z.string(), z.any()).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const executionId = await n8nBidirectionalSync.executeWorkflowFromDashboard(
        input.workflowId,
        input.data
      );
      return {
        success: !!executionId,
        executionId,
        message: executionId ? 'Workflow ejecutado' : 'Error al ejecutar workflow',
      };
    }),

  /**
   * Obtener estado en tiempo real de un workflow
   */
  getRealtimeStatus: protectedProcedure
    .input(
      z.object({
        workflowId: z.string(),
      })
    )
    .query(async ({ input }) => {
      return await n8nBidirectionalSync.getRealtimeWorkflowStatus(input.workflowId);
    }),

  /**
   * Iniciar sincronización periódica
   */
  startPeriodicSync: protectedProcedure.mutation(async () => {
    await n8nBidirectionalSync.periodicSync();
    return { success: true, message: 'Sincronización periódica iniciada' };
  }),
});
