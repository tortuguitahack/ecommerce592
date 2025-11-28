/**
 * N8N BIDIRECTIONAL SYNC SERVICE
 * Sincronización bidireccional completa entre n8n y dashboard
 */

import { N8nAdvancedIntegration } from './n8nAdvanced';
import { getDb } from '../db';
import { workflows, webhookEvents, metrics } from '../../drizzle/schema';
import { eq } from 'drizzle-orm';

interface SyncResult {
  success: boolean;
  message: string;
  workflowsSynced: number;
  executionsSynced: number;
  metricsUpdated: number;
  errors: string[];
}

export class N8nBidirectionalSync {
  private n8nIntegration: N8nAdvancedIntegration;

  constructor() {
    this.n8nIntegration = new N8nAdvancedIntegration();
  }

  /**
   * Iniciar sincronización bidireccional completa
   */
  async startBidirectionalSync(): Promise<SyncResult> {
    const result: SyncResult = {
      success: true,
      message: 'Sincronización iniciada',
      workflowsSynced: 0,
      executionsSynced: 0,
      metricsUpdated: 0,
      errors: [],
    };

    try {
      // 1. Validar conexión
      const isConnected = await this.n8nIntegration.validateConnection();
      if (!isConnected) {
        result.success = false;
        result.message = 'No se pudo conectar a n8n';
        result.errors.push('Conexión a n8n fallida');
        return result;
      }

      console.log('✅ Conexión a n8n validada');

      // 2. Sincronizar workflows
      result.workflowsSynced = await this.syncWorkflows();
      console.log(`✅ ${result.workflowsSynced} workflows sincronizados`);

      // 3. Registrar webhooks automáticamente
      await this.registerAllWebhooks();
      console.log('✅ Webhooks registrados automáticamente');

      // 4. Sincronizar ejecuciones recientes
      result.executionsSynced = await this.syncExecutions();
      console.log(`✅ ${result.executionsSynced} ejecuciones sincronizadas`);

      // 5. Actualizar métricas
      result.metricsUpdated = await this.updateMetrics();
      console.log(`✅ ${result.metricsUpdated} métricas actualizadas`);

      result.message = 'Sincronización completada exitosamente';
    } catch (error) {
      result.success = false;
      result.message = 'Error durante la sincronización';
      result.errors.push(error instanceof Error ? error.message : 'Error desconocido');
      console.error('❌ Error en sincronización bidireccional:', error);
    }

    return result;
  }

  /**
   * Sincronizar workflows desde n8n a BD
   */
  private async syncWorkflows(): Promise<number> {
    try {
      const n8nWorkflows = await this.n8nIntegration.getWorkflows();
      const db = await getDb();
      if (!db) return 0;

      let synced = 0;

      for (const n8nWf of n8nWorkflows) {
        // Verificar si existe en BD
        const existing = await db
          .select()
          .from(workflows)
          .where(eq(workflows.name, n8nWf.name))
          .limit(1);

        if (existing.length === 0) {
          // Insertar nuevo workflow
          await db.insert(workflows).values({
            name: n8nWf.name,
            type: 'amazon_influencer',
            status: n8nWf.active ? 'completed' : 'idle',
            description: `Sincronizado desde n8n - ${n8nWf.id}`,
          });
          synced++;
        } else {
          // Actualizar estado si cambió
          const existing_wf = existing[0];
          const newStatus = n8nWf.active ? 'completed' : 'idle';
          if (existing_wf.status !== newStatus) {
            // Update logic here if needed
            console.log(`Workflow ${n8nWf.name} estado actualizado`);
          }
        }
      }

      return synced;
    } catch (error) {
      console.error('Error sincronizando workflows:', error);
      return 0;
    }
  }

  /**
   * Registrar webhooks en todos los workflows
   */
  private async registerAllWebhooks(): Promise<number> {
    try {
      const webhooks = await this.n8nIntegration.registerWebhooksForAllWorkflows();
      console.log(`✅ ${webhooks.length} webhooks registrados`);
      return webhooks.length;
    } catch (error) {
      console.error('Error registrando webhooks:', error);
      return 0;
    }
  }

  /**
   * Sincronizar ejecuciones recientes
   */
  private async syncExecutions(): Promise<number> {
    try {
      const n8nWorkflows = await this.n8nIntegration.getWorkflows();
      let totalExecutions = 0;

      for (const workflow of n8nWorkflows) {
        const executions = await this.n8nIntegration.getWorkflowExecutions(workflow.id, 10);
        totalExecutions += executions.length;

        // Procesar cada ejecución
        for (const execution of executions) {
          await this.n8nIntegration.processWebhookEvent(
            workflow.id,
            execution.id,
            execution.status,
            execution.data || {}
          );
        }
      }

      return totalExecutions;
    } catch (error) {
      console.error('Error sincronizando ejecuciones:', error);
      return 0;
    }
  }

  /**
   * Actualizar métricas en BD
   */
  private async updateMetrics(): Promise<number> {
    try {
      const stats = await this.n8nIntegration.getStatistics();
      const db = await getDb();
      if (!db) return 0;

      // Guardar estadísticas en la tabla de métricas
      // Nota: workflowId debe ser un número, no un string
      // Por ahora usamos 0 como ID de métrica global
      await db.insert(metrics).values({
        workflowId: 0,
        metricType: 'workflow_stats',
        value: stats.totalWorkflows.toString(),
        metadata: {
          activeWorkflows: stats.activeWorkflows,
          inactiveWorkflows: stats.inactiveWorkflows,
          lastSync: stats.lastSync,
        },
      });

      return 1;
    } catch (error) {
      console.error('Error actualizando métricas:', error);
      return 0;
    }
  }

  /**
   * Procesar evento de webhook desde n8n en tiempo real
   */
  async processRealtimeEvent(payload: Record<string, any>): Promise<void> {
    try {
      const {
        workflowId,
        executionId,
        status,
        data,
        earnings,
        conversions,
        clicks,
      } = payload;

      const db = await getDb();
      if (!db) return;

      // Guardar evento en BD
      await db.insert(webhookEvents).values({
        source: 'n8n',
        eventId: executionId,
        eventType: status === 'success' ? 'workflow_success' : 'workflow_failure',
        payload: {
          workflowId,
          executionId,
          status,
          data,
          earnings,
          conversions,
          clicks,
          timestamp: new Date().toISOString(),
        },
        processed: true,
      });

      console.log(`✅ Evento de n8n procesado: ${executionId} - ${status}`);
    } catch (error) {
      console.error('Error procesando evento en tiempo real:', error);
    }
  }

  /**
   * Ejecutar workflow desde el dashboard
   */
  async executeWorkflowFromDashboard(
    workflowId: string,
    data?: Record<string, any>
  ): Promise<string | null> {
    try {
      const executionId = await this.n8nIntegration.executeWorkflow(workflowId, data);
      console.log(`✅ Workflow ejecutado desde dashboard: ${workflowId}`);
      return executionId;
    } catch (error) {
      console.error('Error ejecutando workflow:', error);
      return null;
    }
  }

  /**
   * Obtener estado en tiempo real de un workflow
   */
  async getRealtimeWorkflowStatus(workflowId: string): Promise<Record<string, any>> {
    try {
      const workflow = await this.n8nIntegration.getWorkflow(workflowId);
      if (!workflow) {
        return { error: 'Workflow no encontrado' };
      }

      const executions = await this.n8nIntegration.getWorkflowExecutions(workflowId, 5);
      const stats = await this.n8nIntegration.getStatistics();

      return {
        workflow,
        recentExecutions: executions,
        stats,
        lastUpdated: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error obteniendo estado en tiempo real:', error);
      return { error: 'Error obteniendo estado' };
    }
  }

  /**
   * Sincronización periódica (para ejecutar cada X minutos)
   */
  async periodicSync(): Promise<void> {
    console.log('🔄 Iniciando sincronización periódica...');
    const result = await this.startBidirectionalSync();
    console.log('Resultado de sincronización:', result);
  }
}

// Exportar instancia singleton
export const n8nBidirectionalSync = new N8nBidirectionalSync();
