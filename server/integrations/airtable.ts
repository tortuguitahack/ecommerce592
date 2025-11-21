/**
 * INTEGRACIÓN AIRTABLE
 * Base de datos centralizada para todas las operaciones
 */

import axios from 'axios';
import credentials from '../../config/credentials';

const AIRTABLE_API = 'https://api.airtable.com/v0';
const TOKEN = credentials.airtable.tokens[1];
const BASE_ID = credentials.airtable.baseIds[1];

/**
 * Obtener registros de una tabla
 */
export async function getRecords(tableName: string, options: any = {}) {
  try {
    const response = await axios.get(
      `${AIRTABLE_API}/${BASE_ID}/${encodeURIComponent(tableName)}`,
      {
        headers: {
          Authorization: `Bearer ${TOKEN}`,
        },
        params: options,
      }
    );

    return response.data.records || [];
  } catch (error) {
    console.error(`❌ Error obteniendo registros de ${tableName}:`, error);
    return [];
  }
}

/**
 * Crear registro en Airtable
 */
export async function createRecord(tableName: string, fields: any) {
  try {
    const response = await axios.post(
      `${AIRTABLE_API}/${BASE_ID}/${encodeURIComponent(tableName)}`,
      {
        records: [
          {
            fields,
          },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    );

    console.log(`✅ Registro creado en ${tableName}`);
    return response.data.records[0];
  } catch (error) {
    console.error(`❌ Error creando registro en ${tableName}:`, error);
    throw error;
  }
}

/**
 * Actualizar registro en Airtable
 */
export async function updateRecord(tableName: string, recordId: string, fields: any) {
  try {
    const response = await axios.patch(
      `${AIRTABLE_API}/${BASE_ID}/${encodeURIComponent(tableName)}/${recordId}`,
      {
        fields,
      },
      {
        headers: {
          Authorization: `Bearer ${TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    );

    console.log(`✅ Registro actualizado en ${tableName}`);
    return response.data;
  } catch (error) {
    console.error(`❌ Error actualizando registro en ${tableName}:`, error);
    throw error;
  }
}

/**
 * Sincronizar transacciones a Airtable
 */
export async function syncTransactions(transactions: any[]) {
  try {
    for (const transaction of transactions) {
      await createRecord('Transacciones', {
        'Workflow ID': transaction.workflowId,
        'Monto': transaction.amount,
        'Moneda': transaction.currency,
        'Estado': transaction.status,
        'Descripción': transaction.description,
        'Fecha': new Date().toISOString(),
      });
    }

    console.log(`✅ ${transactions.length} transacciones sincronizadas a Airtable`);
  } catch (error) {
    console.error('❌ Error sincronizando transacciones a Airtable:', error);
  }
}

/**
 * Sincronizar workflows a Airtable
 */
export async function syncWorkflows(workflows: any[]) {
  try {
    for (const workflow of workflows) {
      await createRecord('Workflows', {
        'Nombre': workflow.name,
        'Estado': workflow.status,
        'Ingresos': workflow.earnings,
        'Ejecuciones': workflow.executions,
        'Tasa de Éxito': workflow.successRate,
        'Última Ejecución': workflow.lastExecution,
      });
    }

    console.log(`✅ ${workflows.length} workflows sincronizados a Airtable`);
  } catch (error) {
    console.error('❌ Error sincronizando workflows a Airtable:', error);
  }
}

/**
 * Obtener resumen de Airtable
 */
export async function getSummary() {
  try {
    const transactions = await getRecords('Transacciones');
    const workflows = await getRecords('Workflows');
    const metrics = await getRecords('Métricas');

    return {
      totalTransactions: transactions.length,
      totalWorkflows: workflows.length,
      totalMetrics: metrics.length,
      lastUpdated: new Date().toISOString(),
    };
  } catch (error) {
    console.error('❌ Error obteniendo resumen de Airtable:', error);
    return null;
  }
}

/**
 * Obtener transacciones de hoy
 */
export async function getTodayTransactions() {
  try {
    const today = new Date().toISOString().split('T')[0];
    const records = await getRecords('Transacciones', {
      filterByFormula: `IS_AFTER({Fecha}, '${today}')`,
    });

    return records;
  } catch (error) {
    console.error('❌ Error obteniendo transacciones de hoy:', error);
    return [];
  }
}

export default {
  getRecords,
  createRecord,
  updateRecord,
  syncTransactions,
  syncWorkflows,
  getSummary,
  getTodayTransactions,
};
