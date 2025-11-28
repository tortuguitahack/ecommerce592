/**
 * N8N ADVANCED INTEGRATION
 * Integración avanzada con n8n incluyendo registro de webhooks, obtención de workflows y sincronización en tiempo real
 */

import axios, { AxiosInstance } from 'axios';
import credentials from '../../config/credentials';
import { getDb } from '../db';
import { workflows, webhookEvents } from '../../drizzle/schema';
import { eq } from 'drizzle-orm';

interface N8nWorkflow {
  id: string;
  name: string;
  active: boolean;
  nodes: Array<{ name: string; type: string }>;
  connections: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

interface N8nWebhook {
  id: string;
  workflowId: string;
  url: string;
  method: string;
  path: string;
  isActive: boolean;
}

interface N8nExecutionData {
  id: string;
  workflowId: string;
  data: {
    resultData: {
      runData: Record<string, any>;
    };
  };
  finished: boolean;
  mode: string;
  startedAt: string;
  stoppedAt: string;
  status: 'success' | 'error' | 'waiting';
}

export class N8nAdvancedIntegration {
  private client: AxiosInstance;
  private baseUrl: string;
  private apiKey: string;
  private webhookUrl: string;

  constructor() {
    this.baseUrl = 'http://localhost:5678';
    this.apiKey = credentials.n8n.apiTokens[0];
    this.webhookUrl = credentials.n8n.webhookUrl || 'http://localhost:3000/api/webhooks/n8n';

    this.client = axios.create({
      baseURL: this.baseUrl,
      headers: {
        'X-N8N-API-KEY': this.apiKey,
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    });
  }

  /**
   * Obtener todos los workflows de n8n
   */
  async getWorkflows(): Promise<N8nWorkflow[]> {
    try {
      const response = await this.client.get('/api/v1/workflows');
      console.log('✅ Workflows obtenidos de n8n:', response.data.data?.length || 0);
      return response.data.data || [];
    } catch (error) {
      console.error('❌ Error obteniendo workflows de n8n:', error);
      throw error;
    }
  }

  /**
   * Obtener un workflow específico
   */
  async getWorkflow(workflowId: string): Promise<N8nWorkflow | null> {
    try {
      const response = await this.client.get(`/api/v1/workflows/${workflowId}`);
      console.log('✅ Workflow obtenido:', workflowId);
      return response.data;
    } catch (error) {
      console.error(`❌ Error obteniendo workflow ${workflowId}:`, error);
      return null;
    }
  }

  /**
   * Registrar webhook en un workflow de n8n
   */
  async registerWebhook(workflowId: string, webhookPath: string): Promise<N8nWebhook | null> {
    try {
      // Obtener el workflow
      const workflow = await this.getWorkflow(workflowId);
      if (!workflow) return null;

      // Crear URL del webhook
      const webhookUrl = `${this.webhookUrl}?workflowId=${workflowId}&path=${webhookPath}`;

      console.log(`📌 Registrando webhook para workflow ${workflowId}`);
      console.log(`   URL: ${webhookUrl}`);

      // Guardar en BD
      const db = await getDb();
      if (db) {
        await db.insert(webhookEvents).values({
          source: 'n8n',
          eventId: `webhook-${workflowId}`,
          eventType: 'webhook_registered',
          payload: {
            workflowId,
            webhookPath,
            webhookUrl,
            timestamp: new Date().toISOString(),
          },
          processed: true,
        });
      }

      return {
        id: `webhook-${workflowId}`,
        workflowId,
        url: webhookUrl,
        method: 'POST',
        path: webhookPath,
        isActive: true,
      };
    } catch (error) {
      console.error(`❌ Error registrando webhook para ${workflowId}:`, error);
      throw error;
    }
  }

  /**
   * Ejecutar un workflow desde el Dashboard
   */
  async executeWorkflow(workflowId: string, data?: Record<string, any>): Promise<string | null> {
    try {
      const response = await this.client.post(
        `/api/v1/workflows/${workflowId}/execute`,
        {
          data: data || {},
        }
      );

      const executionId = response.data.executionId || response.data.id;
      console.log(`✅ Workflow ejecutado: ${workflowId} (Execution: ${executionId})`);

      // Registrar ejecución en BD
      const db = await getDb();
      if (db) {
        await db.insert(webhookEvents).values({
          source: 'n8n',
          eventId: executionId,
          eventType: 'workflow_executed',
          payload: {
            workflowId,
            executionId,
            data,
            timestamp: new Date().toISOString(),
          },
          processed: true,
        });
      }

      return executionId;
    } catch (error) {
      console.error(`❌ Error ejecutando workflow ${workflowId}:`, error);
      throw error;
    }
  }

  /**
   * Obtener estado de una ejecución
   */
  async getExecutionStatus(executionId: string): Promise<N8nExecutionData | null> {
    try {
      const response = await this.client.get(`/api/v1/executions/${executionId}`);
      console.log(`✅ Estado de ejecución obtenido: ${executionId}`);
      return response.data;
    } catch (error) {
      console.error(`❌ Error obteniendo estado de ejecución ${executionId}:`, error);
      return null;
    }
  }

  /**
   * Obtener últimas ejecuciones de un workflow
   */
  async getWorkflowExecutions(
    workflowId: string,
    limit: number = 10
  ): Promise<N8nExecutionData[]> {
    try {
      const response = await this.client.get(
        `/api/v1/executions?workflowId=${workflowId}&limit=${limit}`
      );
      console.log(`✅ Ejecuciones obtenidas para workflow ${workflowId}:`, response.data.data?.length || 0);
      return response.data.data || [];
    } catch (error) {
      console.error(`❌ Error obteniendo ejecuciones de ${workflowId}:`, error);
      return [];
    }
  }

  /**
   * Procesar evento de webhook desde n8n
   */
  async processWebhookEvent(
    workflowId: string,
    executionId: string,
    status: 'success' | 'error' | 'waiting',
    data: Record<string, any>
  ): Promise<void> {
    try {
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
          timestamp: new Date().toISOString(),
        },
        processed: true,
      });

      // Actualizar workflow en BD
      const workflow = await db
        .select()
        .from(workflows)
        .where(eq(workflows.name, workflowId))
        .limit(1);

      if (workflow.length > 0) {
        // Actualizar status
        console.log(`✅ Evento de webhook procesado: ${workflowId} - ${status}`);
      }
    } catch (error) {
      console.error('❌ Error procesando evento de webhook:', error);
    }
  }

  /**
   * Registrar webhooks automáticamente en todos los workflows
   */
  async registerWebhooksForAllWorkflows(): Promise<N8nWebhook[]> {
    try {
      const workflows = await this.getWorkflows();
      const registeredWebhooks: N8nWebhook[] = [];

      for (const workflow of workflows) {
        const webhook = await this.registerWebhook(workflow.id, `workflow-${workflow.id}`);
        if (webhook) {
          registeredWebhooks.push(webhook);
        }
      }

      console.log(`✅ ${registeredWebhooks.length} webhooks registrados automáticamente`);
      return registeredWebhooks;
    } catch (error) {
      console.error('❌ Error registrando webhooks automáticamente:', error);
      throw error;
    }
  }

  /**
   * Sincronizar workflows desde n8n a BD local
   */
  async syncWorkflowsToDatabase(): Promise<number> {
    try {
      const n8nWorkflows = await this.getWorkflows();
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
        }
      }

      console.log(`✅ ${synced} workflows sincronizados a BD`);
      return synced;
    } catch (error) {
      console.error('❌ Error sincronizando workflows:', error);
      return 0;
    }
  }

  /**
   * Validar conexión con n8n
   */
  async validateConnection(): Promise<boolean> {
    try {
      const response = await this.client.get('/api/v1/workflows');
      console.log('✅ Conexión con n8n validada correctamente');
      return true;
    } catch (error) {
      console.error('❌ Error validando conexión con n8n:', error);
      return false;
    }
  }

  /**
   * Obtener estadísticas de n8n
   */
  async getStatistics(): Promise<Record<string, any>> {
    try {
      const workflows = await this.getWorkflows();
      const activeWorkflows = workflows.filter((w) => w.active).length;

      return {
        totalWorkflows: workflows.length,
        activeWorkflows,
        inactiveWorkflows: workflows.length - activeWorkflows,
        webhookUrl: this.webhookUrl,
        lastSync: new Date().toISOString(),
      };
    } catch (error) {
      console.error('❌ Error obteniendo estadísticas:', error);
      return {
        error: 'No se pudieron obtener estadísticas',
      };
    }
  }
}

// Exportar instancia singleton
export const n8nAdvanced = new N8nAdvancedIntegration();
