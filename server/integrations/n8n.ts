/**
 * INTEGRACIÓN N8N
 * Control y monitoreo de workflows automatizados
 */

import axios from 'axios';
import credentials from '../../config/credentials';

const N8N_API = 'http://localhost:5678/api/v1';
const API_TOKEN = credentials.n8n.apiTokens[0];

/**
 * Obtener lista de workflows
 */
export async function getWorkflows() {
  try {
    const response = await axios.get(`${N8N_API}/workflows`, {
      headers: {
        'X-N8N-API-KEY': API_TOKEN,
      },
    });

    return response.data.data || [];
  } catch (error) {
    console.error('❌ Error obteniendo workflows de n8n:', error);
    return [];
  }
}

/**
 * Obtener detalles de un workflow
 */
export async function getWorkflowDetails(workflowId: string) {
  try {
    const response = await axios.get(`${N8N_API}/workflows/${workflowId}`, {
      headers: {
        'X-N8N-API-KEY': API_TOKEN,
      },
    });

    return response.data;
  } catch (error) {
    console.error(`❌ Error obteniendo detalles del workflow ${workflowId}:`, error);
    return null;
  }
}

/**
 * Ejecutar workflow
 */
export async function executeWorkflow(workflowId: string, data: any = {}) {
  try {
    const response = await axios.post(
      `${N8N_API}/workflows/${workflowId}/execute`,
      data,
      {
        headers: {
          'X-N8N-API-KEY': API_TOKEN,
        },
      }
    );

    console.log(`✅ Workflow ${workflowId} ejecutado`);
    return response.data;
  } catch (error) {
    console.error(`❌ Error ejecutando workflow ${workflowId}:`, error);
    throw error;
  }
}

/**
 * Obtener ejecuciones de un workflow
 */
export async function getWorkflowExecutions(workflowId: string, limit: number = 10) {
  try {
    const response = await axios.get(`${N8N_API}/workflows/${workflowId}/executions`, {
      headers: {
        'X-N8N-API-KEY': API_TOKEN,
      },
      params: {
        limit,
      },
    });

    return response.data.data || [];
  } catch (error) {
    console.error(`❌ Error obteniendo ejecuciones del workflow ${workflowId}:`, error);
    return [];
  }
}

/**
 * Obtener detalles de una ejecución
 */
export async function getExecutionDetails(executionId: string) {
  try {
    const response = await axios.get(`${N8N_API}/executions/${executionId}`, {
      headers: {
        'X-N8N-API-KEY': API_TOKEN,
      },
    });

    return response.data;
  } catch (error) {
    console.error(`❌ Error obteniendo detalles de ejecución ${executionId}:`, error);
    return null;
  }
}

/**
 * Obtener estadísticas de workflows
 */
export async function getWorkflowsStatistics() {
  try {
    const workflows = await getWorkflows();
    
    const stats = {
      totalWorkflows: workflows.length,
      activeWorkflows: workflows.filter((w: any) => w.active).length,
      inactiveWorkflows: workflows.filter((w: any) => !w.active).length,
      workflows: workflows.map((w: any) => ({
        id: w.id,
        name: w.name,
        active: w.active,
        createdAt: w.createdAt,
        updatedAt: w.updatedAt,
      })),
    };

    return stats;
  } catch (error) {
    console.error('❌ Error obteniendo estadísticas de workflows:', error);
    return null;
  }
}

/**
 * Activar workflow
 */
export async function activateWorkflow(workflowId: string) {
  try {
    const response = await axios.patch(
      `${N8N_API}/workflows/${workflowId}`,
      { active: true },
      {
        headers: {
          'X-N8N-API-KEY': API_TOKEN,
        },
      }
    );

    console.log(`✅ Workflow ${workflowId} activado`);
    return response.data;
  } catch (error) {
    console.error(`❌ Error activando workflow ${workflowId}:`, error);
    throw error;
  }
}

/**
 * Desactivar workflow
 */
export async function deactivateWorkflow(workflowId: string) {
  try {
    const response = await axios.patch(
      `${N8N_API}/workflows/${workflowId}`,
      { active: false },
      {
        headers: {
          'X-N8N-API-KEY': API_TOKEN,
        },
      }
    );

    console.log(`✅ Workflow ${workflowId} desactivado`);
    return response.data;
  } catch (error) {
    console.error(`❌ Error desactivando workflow ${workflowId}:`, error);
    throw error;
  }
}

/**
 * Obtener ejecuciones fallidas
 */
export async function getFailedExecutions(limit: number = 20) {
  try {
    const response = await axios.get(`${N8N_API}/executions`, {
      headers: {
        'X-N8N-API-KEY': API_TOKEN,
      },
      params: {
        status: 'error',
        limit,
      },
    });

    return response.data.data || [];
  } catch (error) {
    console.error('❌ Error obteniendo ejecuciones fallidas:', error);
    return [];
  }
}

export default {
  getWorkflows,
  getWorkflowDetails,
  executeWorkflow,
  getWorkflowExecutions,
  getExecutionDetails,
  getWorkflowsStatistics,
  activateWorkflow,
  deactivateWorkflow,
  getFailedExecutions,
};
