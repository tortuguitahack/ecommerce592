/**
 * SINCRONIZACIÓN BIDIRECCIONAL CON N8N
 * Webhooks en tiempo real para actualizar métricas del Dashboard
 */

import axios from 'axios';
import { getDb } from '../db';
import { eq, sql } from 'drizzle-orm';
import { workflows, webhookEvents } from '../../drizzle/schema';

const N8N_API_URL = process.env.N8N_API_URL || 'https://n8n.example.com/api/v1';
const N8N_API_KEY = process.env.N8N_API_KEY || '';
const WEBHOOK_BASE_URL = process.env.WEBHOOK_BASE_URL || 'https://your-domain.com/api/webhooks';

interface WorkflowExecutionEvent {
  workflowId: string;
  workflowName: string;
  executionId: string;
  status: 'success' | 'failed' | 'running';
  duration: number;
  timestamp: string;
  data?: Record<string, any>;
  earnings?: number;
  conversions?: number;
  clicks?: number;
  error?: string;
}

/**
 * Registrar webhook en n8n para recibir eventos de workflows
 */
export async function registerN8nWebhook(workflowId: string, workflowName: string) {
  try {
    const webhookUrl = `${WEBHOOK_BASE_URL}/n8n/${workflowId}`;

    const response = await axios.post(
      `${N8N_API_URL}/workflows/${workflowId}/webhooks`,
      {
        name: `Dashboard Sync - ${workflowName}`,
        url: webhookUrl,
        events: ['workflow.execution.completed', 'workflow.execution.failed', 'workflow.execution.running'],
        active: true,
      },
      {
        headers: {
          'X-N8N-API-KEY': N8N_API_KEY,
          'Content-Type': 'application/json',
        },
      }
    );

    console.log(`✅ Webhook registrado para workflow ${workflowName}:`, response.data);
    return response.data;
  } catch (error) {
    console.error(`❌ Error registrando webhook para ${workflowName}:`, error);
    throw error;
  }
}

/**
 * Procesar evento de ejecución de workflow desde n8n
 */
export async function processWorkflowExecutionEvent(event: WorkflowExecutionEvent) {
  try {
    const db = await getDb();
    if (!db) throw new Error('Database not available');

    // Registrar evento en BD
    await db.insert(webhookEvents).values({
      source: 'n8n',
      eventId: `n8n-${event.executionId}`,
      eventType: event.status === 'success' ? 'workflow_completed' : 'workflow_failed',
      payload: event,
      processed: true,
      processedAt: new Date(),
    });

    // Actualizar métricas del workflow
    if (event.status === 'success') {
      await db
        .update(workflows)
        .set({
          lastRun: new Date(event.timestamp),
          updatedAt: new Date(),
        })
        .where(eq(workflows.name, event.workflowName));

      console.log(`✅ Workflow ${event.workflowName} ejecutado exitosamente - Earnings: $${event.earnings}`);
    } else if (event.status === 'failed') {
      await db
        .update(workflows)
        .set({
          status: 'failed',
          lastRun: new Date(event.timestamp),
          updatedAt: new Date(),
        })
        .where(eq(workflows.name, event.workflowName));

      console.log(`❌ Workflow ${event.workflowName} falló - Error: ${event.error}`);
    }

    return { success: true, message: 'Evento procesado correctamente' };
  } catch (error) {
    console.error('Error procesando evento de n8n:', error);
    throw error;
  }
}

/**
 * Obtener estado de todos los workflows en n8n
 */
export async function getN8nWorkflowsStatus() {
  try {
    const response = await axios.get(`${N8N_API_URL}/workflows`, {
      headers: {
        'X-N8N-API-KEY': N8N_API_KEY,
      },
    });

    const workflows = response.data.data.map((wf: any) => ({
      id: wf.id,
      name: wf.name,
      active: wf.active,
      createdAt: wf.createdAt,
      updatedAt: wf.updatedAt,
    }));

    console.log(`✅ Obtenidos ${workflows.length} workflows de n8n`);
    return workflows;
  } catch (error) {
    console.error('Error obteniendo workflows de n8n:', error);
    throw error;
  }
}

/**
 * Obtener ejecuciones recientes de un workflow
 */
export async function getN8nWorkflowExecutions(workflowId: string, limit: number = 10) {
  try {
    const response = await axios.get(`${N8N_API_URL}/workflows/${workflowId}/executions`, {
      headers: {
        'X-N8N-API-KEY': N8N_API_KEY,
      },
      params: {
        limit,
        sort: '-startedAt',
      },
    });

    const executions = response.data.data.map((exec: any) => ({
      id: exec.id,
      status: exec.finished ? (exec.success ? 'success' : 'failed') : 'running',
      startedAt: exec.startedAt,
      finishedAt: exec.finishedAt,
      duration: exec.finishedAt ? new Date(exec.finishedAt).getTime() - new Date(exec.startedAt).getTime() : null,
      error: exec.data?.resultData?.error || null,
    }));

    console.log(`✅ Obtenidas ${executions.length} ejecuciones del workflow ${workflowId}`);
    return executions;
  } catch (error) {
    console.error(`Error obteniendo ejecuciones del workflow ${workflowId}:`, error);
    throw error;
  }
}

/**
 * Ejecutar workflow desde el Dashboard
 */
export async function triggerN8nWorkflow(workflowId: string, data?: Record<string, any>) {
  try {
    const response = await axios.post(
      `${N8N_API_URL}/workflows/${workflowId}/execute`,
      {
        data: data || {},
      },
      {
        headers: {
          'X-N8N-API-KEY': N8N_API_KEY,
          'Content-Type': 'application/json',
        },
      }
    );

    console.log(`✅ Workflow ${workflowId} ejecutado desde Dashboard`);
    return response.data;
  } catch (error) {
    console.error(`Error ejecutando workflow ${workflowId}:`, error);
    throw error;
  }
}

/**
 * Actualizar estado de workflow en n8n
 */
export async function updateN8nWorkflowStatus(workflowId: string, active: boolean) {
  try {
    const response = await axios.patch(
      `${N8N_API_URL}/workflows/${workflowId}`,
      {
        active,
      },
      {
        headers: {
          'X-N8N-API-KEY': N8N_API_KEY,
          'Content-Type': 'application/json',
        },
      }
    );

    console.log(`✅ Workflow ${workflowId} actualizado - Active: ${active}`);
    return response.data;
  } catch (error) {
    console.error(`Error actualizando workflow ${workflowId}:`, error);
    throw error;
  }
}

/**
 * Sincronizar métricas de n8n al Dashboard
 */
export async function syncN8nMetricsToDatabase() {
  try {
    const db = await getDb();
    if (!db) throw new Error('Database not available');

    // Obtener workflows de n8n
    const n8nWorkflows = await getN8nWorkflowsStatus();

    // Actualizar cada workflow en la BD
    for (const wf of n8nWorkflows) {
      const executions = await getN8nWorkflowExecutions(wf.id, 100);

      const successCount = executions.filter((e: any) => e.status === 'success').length;
      const errorCount = executions.filter((e: any) => e.status === 'failed').length;
      const avgDuration =
        executions.filter((e: any) => e.duration).reduce((sum: number, e: any) => sum + (e.duration || 0), 0) /
        executions.filter((e: any) => e.duration).length;

      await db
        .update(workflows)
        .set({
          lastRun: new Date(),
          status: 'completed',
          updatedAt: new Date(),
        })
        .where(eq(workflows.name, wf.name));

      console.log(`✅ Sincronizadas métricas del workflow ${wf.name}`);
    }

    console.log(`✅ Sincronización completa de ${n8nWorkflows.length} workflows`);
    return { success: true, workflowsCount: n8nWorkflows.length };
  } catch (error) {
    console.error('Error sincronizando métricas de n8n:', error);
    throw error;
  }
}
