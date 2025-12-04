/**
 * EXPERT CONTROL ROUTER
 * tRPC router para control centralizado de Antigravity + n8n + Stripe
 */

import { router, protectedProcedure } from '../_core/trpc';
import { z } from 'zod';
import { antigravityOrchestrator } from '../integrations/antigravityOrchestrator';
import { webDataCollector } from '../integrations/webDataCollector';
import { stripePaymentProcessor } from '../integrations/stripePaymentProcessor';

export const expertControlRouter = router({
  /**
   * Inicializar orquestación
   */
  initializeOrchestration: protectedProcedure.mutation(async () => {
    await antigravityOrchestrator.initialize();
    return { success: true, message: 'Orquestación inicializada' };
  }),

  /**
   * Iniciar recopilación de datos
   */
  startDataCollection: protectedProcedure.mutation(async () => {
    const result = await antigravityOrchestrator.orchestrateDataCollection();
    return result;
  }),

  /**
   * Recopilar datos de todas las plataformas
   */
  collectAllData: protectedProcedure.mutation(async () => {
    const result = await webDataCollector.collectAllData();
    return result;
  }),

  /**
   * Recopilar datos de plataforma específica
   */
  collectPlatformData: protectedProcedure
    .input(
      z.object({
        platform: z.enum(['amazon', 'gumroad', 'opensea', 'bandcamp', 'substack']),
      })
    )
    .mutation(async ({ input }) => {
      const data = await webDataCollector.forceCollect(input.platform);
      return data || { error: `No se pudo recopilar datos de ${input.platform}` };
    }),

  /**
   * Procesar pago de workflow
   */
  processPayment: protectedProcedure
    .input(
      z.object({
        workflowId: z.string(),
        executionId: z.string(),
        amount: z.number().positive(),
        currency: z.string().default('usd'),
        metadata: z.record(z.string(), z.any()).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const result = await stripePaymentProcessor.processWorkflowPayment({
        workflowId: input.workflowId,
        executionId: input.executionId,
        amount: input.amount,
        currency: input.currency,
        metadata: input.metadata || {},
      });

      return result;
    }),

  /**
   * Calcular monto de pago
   */
  calculatePaymentAmount: protectedProcedure
    .input(
      z.object({
        conversions: z.number().optional(),
        clicks: z.number().optional(),
        sales: z.number().optional(),
        successRate: z.number().optional(),
      })
    )
    .query(({ input }) => {
      const amount = stripePaymentProcessor.calculatePaymentAmount(input);
      const isValid = stripePaymentProcessor.isValidPaymentAmount(amount);

      return {
        amount: Math.round(amount * 100) / 100,
        isValid,
        message: isValid ? 'Monto válido' : 'Monto fuera de rango',
      };
    }),

  /**
   * Obtener estado de pago
   */
  getPaymentStatus: protectedProcedure
    .input(
      z.object({
        paymentIntentId: z.string(),
      })
    )
    .query(async ({ input }) => {
      const status = await stripePaymentProcessor.getPaymentStatus(input.paymentIntentId);
      return status || { error: 'No se pudo obtener estado de pago' };
    }),

  /**
   * Obtener balance de cuenta Stripe
   */
  getAccountBalance: protectedProcedure.query(async () => {
    const balance = await stripePaymentProcessor.getAccountBalance();
    return balance || { error: 'No se pudo obtener balance' };
  }),

  /**
   * Listar transacciones recientes
   */
  listTransactions: protectedProcedure
    .input(
      z.object({
        limit: z.number().int().min(1).max(100).default(10),
      })
    )
    .query(async ({ input }) => {
      const transactions = await stripePaymentProcessor.listTransactions(input.limit);
      return transactions;
    }),

  /**
   * Obtener información de cuenta bancaria
   */
  getBankAccountInfo: protectedProcedure.query(() => {
    return stripePaymentProcessor.getBankAccountInfo();
  }),

  /**
   * Obtener estado de agentes
   */
  getAgentsStatus: protectedProcedure.query(() => {
    return antigravityOrchestrator.getAgentsStatus();
  }),

  /**
   * Obtener estado de tareas
   */
  getTasksStatus: protectedProcedure.query(() => {
    return antigravityOrchestrator.getTasksStatus();
  }),

  /**
   * Obtener estadísticas de orquestación
   */
  getOrchestrationStats: protectedProcedure.query(() => {
    return antigravityOrchestrator.getStatistics();
  }),

  /**
   * Obtener historial de recopilaciones
   */
  getCollectionHistory: protectedProcedure.query(() => {
    return webDataCollector.getCollectionHistory();
  }),

  /**
   * Ejecutar flujo completo (orquestación + recopilación + pago)
   */
  executeFullFlow: protectedProcedure
    .input(
      z.object({
        workflowId: z.string(),
        executionId: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const result = {
        success: true,
        steps: [] as Array<{
          step: string;
          status: 'completed' | 'failed';
          data?: any;
          error?: string;
        }>,
      };

      try {
        // Paso 1: Recopilar datos
        console.log('📊 Paso 1: Recopilando datos...');
        const collectionResult = await webDataCollector.collectAllData();
        result.steps.push({
          step: 'data_collection',
          status: collectionResult.success ? 'completed' : 'failed',
          data: collectionResult,
        });

        if (!collectionResult.success) {
          throw new Error('Error en recopilación de datos');
        }

        // Paso 2: Calcular pago
        console.log('💰 Paso 2: Calculando pago...');
        const paymentAmount = stripePaymentProcessor.calculatePaymentAmount({
          conversions: collectionResult.totalConversions,
          clicks: collectionResult.totalClicks,
          successRate: 95,
        });

        result.steps.push({
          step: 'payment_calculation',
          status: 'completed',
          data: { amount: paymentAmount },
        });

        // Paso 3: Procesar pago
        console.log('💳 Paso 3: Procesando pago...');
        const paymentResult = await stripePaymentProcessor.processWorkflowPayment({
          workflowId: input.workflowId,
          executionId: input.executionId,
          amount: paymentAmount,
          currency: 'usd',
          metadata: {
            dataCollected: collectionResult.platforms.length,
            totalEarnings: collectionResult.totalEarnings,
          },
        });

        result.steps.push({
          step: 'payment_processing',
          status: paymentResult.success ? 'completed' : 'failed',
          data: paymentResult,
        });

        if (!paymentResult.success) {
          throw new Error('Error procesando pago');
        }

        console.log('✅ Flujo completo ejecutado exitosamente');
      } catch (error) {
        result.success = false;
        result.steps.push({
          step: 'error',
          status: 'failed',
          error: error instanceof Error ? error.message : 'Error desconocido',
        });
        console.error('❌ Error en flujo completo:', error);
      }

      return result;
    }),
});
