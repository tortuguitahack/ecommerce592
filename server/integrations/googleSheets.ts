/**
 * INTEGRACIÓN GOOGLE SHEETS
 * Sincronización bidireccional de datos en tiempo real
 */

import { google } from 'googleapis';
import credentials from '../../config/credentials';

const sheets = google.sheets('v4');

// Inicializar cliente de Google
const auth = new google.auth.GoogleAuth({
  credentials: {
    type: 'service_account',
    project_id: 'ecosistema-monitoreo',
    private_key_id: process.env.GOOGLE_PRIVATE_KEY_ID,
    private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    client_email: process.env.GOOGLE_CLIENT_EMAIL,
    client_id: process.env.GOOGLE_CLIENT_ID,
  } as any,
  scopes: ['https://www.googleapis.com/auth/spreadsheets'],
});

/**
 * Leer datos de Google Sheets
 */
export async function readGoogleSheet(range: string) {
  try {
    const response = await sheets.spreadsheets.values.get({
      auth,
      spreadsheetId: credentials.googleSheets.sheetId,
      range,
    });

    return response.data.values || [];
  } catch (error) {
    console.error('❌ Error leyendo Google Sheets:', error);
    throw error;
  }
}

/**
 * Escribir datos en Google Sheets
 */
export async function writeGoogleSheet(range: string, values: any[][]) {
  try {
    const response = await sheets.spreadsheets.values.update({
      auth,
      spreadsheetId: credentials.googleSheets.sheetId,
      range,
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values,
      },
    });

    return response.data;
  } catch (error) {
    console.error('❌ Error escribiendo en Google Sheets:', error);
    throw error;
  }
}

/**
 * Sincronizar métricas de workflows a Google Sheets
 */
export async function syncWorkflowMetrics(workflowData: any[]) {
  try {
    const range = 'Workflows!A2:Z';
    await writeGoogleSheet(range, workflowData);
    console.log('✅ Métricas de workflows sincronizadas a Google Sheets');
  } catch (error) {
    console.error('❌ Error sincronizando workflows:', error);
  }
}

/**
 * Sincronizar transacciones a Google Sheets
 */
export async function syncTransactions(transactions: any[]) {
  try {
    const range = 'Transacciones!A2:Z';
    await writeGoogleSheet(range, transactions);
    console.log('✅ Transacciones sincronizadas a Google Sheets');
  } catch (error) {
    console.error('❌ Error sincronizando transacciones:', error);
  }
}

/**
 * Sincronizar Tracking IDs de Amazon a Google Sheets
 */
export async function syncAmazonTrackingIds(trackingIds: any[]) {
  try {
    const range = 'Amazon Tracking!A2:Z';
    await writeGoogleSheet(range, trackingIds);
    console.log('✅ Tracking IDs de Amazon sincronizados a Google Sheets');
  } catch (error) {
    console.error('❌ Error sincronizando Tracking IDs:', error);
  }
}

/**
 * Leer configuración de campañas desde Google Sheets
 */
export async function readCampaignConfig() {
  try {
    const data = await readGoogleSheet('Campañas!A1:Z100');
    return data;
  } catch (error) {
    console.error('❌ Error leyendo configuración de campañas:', error);
    return [];
  }
}

export default {
  readGoogleSheet,
  writeGoogleSheet,
  syncWorkflowMetrics,
  syncTransactions,
  syncAmazonTrackingIds,
  readCampaignConfig,
};
