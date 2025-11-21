/**
 * INTEGRACIÓN HOTMART
 * Sincronización de ventas y comisiones en tiempo real
 */

import axios from 'axios';
import credentials from '../../config/credentials';

const HOTMART_API = 'https://api.hotmart.com/payment/api/v1';

/**
 * Obtener token de autenticación Hotmart
 */
async function getHotmartToken(clientId: string, clientSecret: string) {
  try {
    const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    
    const response = await axios.post(
      'https://api.hotmart.com/oauth/token',
      {
        grant_type: 'client_credentials',
      },
      {
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

    return response.data.access_token;
  } catch (error) {
    console.error('❌ Error obteniendo token Hotmart:', error);
    throw error;
  }
}

/**
 * Obtener ventas de Hotmart
 */
export async function getHotmartSales(startDate: string, endDate: string) {
  try {
    const token = await getHotmartToken(
      credentials.hotmart.clientIds[0],
      credentials.hotmart.clientSecrets[0]
    );

    const response = await axios.get(`${HOTMART_API}/sales`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      params: {
        start_date: startDate,
        end_date: endDate,
        status: 'completed',
      },
    });

    return response.data.items || [];
  } catch (error) {
    console.error('❌ Error obteniendo ventas de Hotmart:', error);
    return [];
  }
}

/**
 * Obtener comisiones de Hotmart
 */
export async function getHotmartCommissions(startDate: string, endDate: string) {
  try {
    const token = await getHotmartToken(
      credentials.hotmart.clientIds[0],
      credentials.hotmart.clientSecrets[0]
    );

    const response = await axios.get(`${HOTMART_API}/commissions`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      params: {
        start_date: startDate,
        end_date: endDate,
      },
    });

    return response.data.items || [];
  } catch (error) {
    console.error('❌ Error obteniendo comisiones de Hotmart:', error);
    return [];
  }
}

/**
 * Sincronizar ventas de Hotmart a la BD
 */
export async function syncHotmartSales(db: any) {
  try {
    const today = new Date().toISOString().split('T')[0];
    const sales = await getHotmartSales(today, today);

    for (const sale of sales) {
      await db.createTransaction({
        workflowId: 7, // Hotmart workflow
        userId: 1,
        amount: sale.price,
        currency: 'USD',
        status: 'completed',
        description: `Hotmart: ${sale.product_name}`,
        source: 'hotmart',
        externalId: sale.id,
      });
    }

    console.log(`✅ ${sales.length} ventas de Hotmart sincronizadas`);
    return sales;
  } catch (error) {
    console.error('❌ Error sincronizando ventas de Hotmart:', error);
    return [];
  }
}

/**
 * Obtener resumen de ingresos Hotmart
 */
export async function getHotmartEarningsSummary(days: number = 30) {
  try {
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000);

    const sales = await getHotmartSales(
      startDate.toISOString().split('T')[0],
      endDate.toISOString().split('T')[0]
    );

    const totalEarnings = sales.reduce((sum: number, sale: any) => sum + (sale.price || 0), 0);
    const totalSales = sales.length;
    const averageSale = totalSales > 0 ? totalEarnings / totalSales : 0;

    return {
      totalEarnings,
      totalSales,
      averageSale,
      period: `${days} días`,
      lastUpdated: new Date().toISOString(),
    };
  } catch (error) {
    console.error('❌ Error obteniendo resumen de Hotmart:', error);
    return null;
  }
}

/**
 * Obtener productos disponibles en Hotmart
 */
export async function getHotmartProducts() {
  try {
    const token = await getHotmartToken(
      credentials.hotmart.clientIds[0],
      credentials.hotmart.clientSecrets[0]
    );

    const response = await axios.get(`${HOTMART_API}/products`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return response.data.items || [];
  } catch (error) {
    console.error('❌ Error obteniendo productos de Hotmart:', error);
    return [];
  }
}

export default {
  getHotmartSales,
  getHotmartCommissions,
  syncHotmartSales,
  getHotmartEarningsSummary,
  getHotmartProducts,
};
