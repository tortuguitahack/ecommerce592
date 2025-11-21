/**
 * INTEGRACIÓN TELEGRAM
 * Alertas en tiempo real de eventos críticos del ecosistema
 */

import axios from 'axios';
import credentials from '../../config/credentials';

const TELEGRAM_API = 'https://api.telegram.org/bot';
const BOT_TOKEN = credentials.telegram.botToken;
const CHAT_ID = credentials.telegram.chatId;

/**
 * Enviar mensaje a Telegram
 */
export async function sendTelegramMessage(message: string, parseMode: 'HTML' | 'Markdown' = 'HTML') {
  try {
    const url = `${TELEGRAM_API}${BOT_TOKEN}/sendMessage`;
    
    const response = await axios.post(url, {
      chat_id: CHAT_ID,
      text: message,
      parse_mode: parseMode,
      disable_web_page_preview: true,
    });

    console.log('✅ Mensaje enviado a Telegram');
    return response.data;
  } catch (error) {
    console.error('❌ Error enviando mensaje a Telegram:', error);
    throw error;
  }
}

/**
 * Alerta de workflow exitoso
 */
export async function alertWorkflowSuccess(workflowName: string, earnings: number) {
  const message = `
🎉 <b>WORKFLOW EXITOSO</b>

📊 <b>Workflow:</b> ${workflowName}
💰 <b>Ingresos:</b> $${earnings.toFixed(2)}
⏰ <b>Hora:</b> ${new Date().toLocaleString('es-ES')}

✅ El workflow se ejecutó correctamente
  `;

  await sendTelegramMessage(message);
}

/**
 * Alerta de workflow fallido
 */
export async function alertWorkflowError(workflowName: string, error: string) {
  const message = `
❌ <b>WORKFLOW FALLIDO</b>

📊 <b>Workflow:</b> ${workflowName}
🚨 <b>Error:</b> ${error}
⏰ <b>Hora:</b> ${new Date().toLocaleString('es-ES')}

⚠️ Requiere atención inmediata
  `;

  await sendTelegramMessage(message);
}

/**
 * Alerta de ingresos diarios
 */
export async function alertDailyEarnings(totalEarnings: number, workflowCount: number) {
  const message = `
💵 <b>RESUMEN DIARIO DE INGRESOS</b>

💰 <b>Total Ingresos:</b> $${totalEarnings.toFixed(2)}
📊 <b>Workflows Ejecutados:</b> ${workflowCount}
📈 <b>Promedio por Workflow:</b> $${(totalEarnings / workflowCount).toFixed(2)}
⏰ <b>Fecha:</b> ${new Date().toLocaleDateString('es-ES')}

🎯 Ecosistema funcionando correctamente
  `;

  await sendTelegramMessage(message);
}

/**
 * Alerta de bajo rendimiento de Tracking ID
 */
export async function alertLowPerformanceTrackingId(trackingId: string, conversionRate: number) {
  const message = `
⚠️ <b>BAJO RENDIMIENTO - TRACKING ID</b>

🔗 <b>Tracking ID:</b> ${trackingId}
📉 <b>Tasa de Conversión:</b> ${(conversionRate * 100).toFixed(2)}%
⏰ <b>Hora:</b> ${new Date().toLocaleString('es-ES')}

💡 Considera rotarlo o revisar la estrategia
  `;

  await sendTelegramMessage(message);
}

/**
 * Alerta de venta en Hotmart
 */
export async function alertHotmartSale(productName: string, amount: number, commission: number) {
  const message = `
🛍️ <b>VENTA EN HOTMART</b>

📦 <b>Producto:</b> ${productName}
💰 <b>Monto:</b> $${amount.toFixed(2)}
💵 <b>Comisión:</b> $${commission.toFixed(2)}
⏰ <b>Hora:</b> ${new Date().toLocaleString('es-ES')}

🎉 ¡Venta registrada exitosamente!
  `;

  await sendTelegramMessage(message);
}

/**
 * Alerta de anomalía en ingresos
 */
export async function alertIncomeAnomaly(currentIncome: number, averageIncome: number, percentageDrop: number) {
  const message = `
🚨 <b>ANOMALÍA EN INGRESOS</b>

📉 <b>Ingresos Actuales:</b> $${currentIncome.toFixed(2)}
📊 <b>Promedio:</b> $${averageIncome.toFixed(2)}
⬇️ <b>Caída:</b> ${percentageDrop.toFixed(2)}%
⏰ <b>Hora:</b> ${new Date().toLocaleString('es-ES')}

⚠️ Revisar workflows y métricas
  `;

  await sendTelegramMessage(message);
}

/**
 * Alerta de sincronización completada
 */
export async function alertSyncCompleted(platform: string, recordsCount: number) {
  const message = `
🔄 <b>SINCRONIZACIÓN COMPLETADA</b>

🌐 <b>Plataforma:</b> ${platform}
📊 <b>Registros Sincronizados:</b> ${recordsCount}
⏰ <b>Hora:</b> ${new Date().toLocaleString('es-ES')}

✅ Datos actualizados correctamente
  `;

  await sendTelegramMessage(message);
}

export default {
  sendTelegramMessage,
  alertWorkflowSuccess,
  alertWorkflowError,
  alertDailyEarnings,
  alertLowPerformanceTrackingId,
  alertHotmartSale,
  alertIncomeAnomaly,
  alertSyncCompleted,
};
