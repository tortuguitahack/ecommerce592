import { router, publicProcedure, protectedProcedure } from '../_core/trpc';
import { n8nOllamaService } from '../integrations/n8nOllamaService';
import { z } from 'zod';

export const n8nOllamaRouter = router({
  // Validar conexiones
  validateConnections: publicProcedure.query(async () => {
    try {
      const connections = await n8nOllamaService.validateConnections();
      return {
        success: true,
        ...connections,
      };
    } catch (error) {
      return {
        success: false,
        n8n: false,
        ollama: false,
        mode: 'simulated',
        error: String(error),
      };
    }
  }),

  // Obtener workflows
  getWorkflows: publicProcedure.query(async () => {
    try {
      const workflows = await n8nOllamaService.getWorkflows();
      return {
        success: true,
        workflows,
        count: workflows.length,
      };
    } catch (error) {
      return {
        success: false,
        workflows: [],
        error: String(error),
      };
    }
  }),

  // Ejecutar workflow
  executeWorkflow: protectedProcedure
    .input(
      z.object({
        workflowId: z.string(),
        data: z.record(z.string(), z.any()).optional(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const execution = await n8nOllamaService.executeWorkflow(input.workflowId, input.data);
        return {
          success: true,
          execution,
        };
      } catch (error) {
        return {
          success: false,
          execution: null,
          error: String(error),
        };
      }
    }),

  // Obtener ejecuciones
  getExecutions: publicProcedure
    .input(
      z.object({
        workflowId: z.string(),
        limit: z.number().default(10),
      })
    )
    .query(async ({ input }) => {
      try {
        const executions = await n8nOllamaService.getExecutions(input.workflowId, input.limit);
        return {
          success: true,
          executions,
          count: executions.length,
        };
      } catch (error) {
        return {
          success: false,
          executions: [],
          error: String(error),
        };
      }
    }),

  // Obtener estadísticas
  getStats: publicProcedure.query(async () => {
    try {
      const stats = await n8nOllamaService.getStats();
      return {
        success: true,
        stats,
      };
    } catch (error) {
      return {
        success: false,
        stats: null,
        error: String(error),
      };
    }
  }),

  // Generar con Ollama
  generateWithOllama: publicProcedure
    .input(
      z.object({
        model: z.string(),
        prompt: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const response = await n8nOllamaService.generateWithOllama(input.model, input.prompt);
        return {
          success: true,
          response,
        };
      } catch (error) {
        return {
          success: false,
          response: null,
          error: String(error),
        };
      }
    }),

  // Obtener modelos de Ollama
  getOllamaModels: publicProcedure.query(async () => {
    try {
      const models = await n8nOllamaService.getOllamaModels();
      return {
        success: true,
        models,
        count: models.length,
      };
    } catch (error) {
      return {
        success: false,
        models: [],
        error: String(error),
      };
    }
  }),

  // Obtener estado del sistema
  getSystemStatus: publicProcedure.query(async () => {
    try {
      const status = await n8nOllamaService.getSystemStatus();
      return {
        success: true,
        ...status,
      };
    } catch (error) {
      return {
        success: false,
        error: String(error),
      };
    }
  }),
});
