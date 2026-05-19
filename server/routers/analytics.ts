/**
 * ROUTER DE ANÁLISIS Y MÉTRICAS
 * Procedimientos para obtener datos de análisis de pagos, conversiones y tendencias
 */

import { router, protectedProcedure } from '../_core/trpc';
import { z } from 'zod';
import * as db from '../db';

export const analyticsRouter = router({
  /**
   * Obtener resumen de métricas principales
   */
  getSummary: protectedProcedure.query(async ({ ctx }) => {
    try {
      // Simular datos de resumen (en producción, consultar BD)
      const totalRevenue = 45230.50;
      const totalTransactions = 1240;
      const conversionRate = 3.2;
      const averageOrderValue = 36.47;
      const activeSubscriptions = 340;
      const monthlyRecurringRevenue = 12800;

      return {
        success: true,
        data: {
          totalRevenue,
          totalTransactions,
          conversionRate,
          averageOrderValue,
          activeSubscriptions,
          monthlyRecurringRevenue,
          timestamp: new Date(),
        },
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }),

  /**
   * Obtener datos de ingresos por período (últimos 30 días)
   */
  getRevenueByDay: protectedProcedure
    .input(
      z.object({
        days: z.number().default(30),
      }),
    )
    .query(async ({ input }) => {
      try {
        const data = [];
        const today = new Date();

        for (let i = input.days - 1; i >= 0; i--) {
          const date = new Date(today);
          date.setDate(date.getDate() - i);

          // Simular datos con variación realista
          const baseRevenue = 1500 + Math.random() * 2000;
          const variance = Math.sin(i / 5) * 500;
          const revenue = Math.max(500, baseRevenue + variance);

          data.push({
            date: date.toISOString().split('T')[0],
            revenue: Math.round(revenue * 100) / 100,
            transactions: Math.floor(20 + Math.random() * 40),
            conversionRate: (2 + Math.random() * 2).toFixed(2),
          });
        }

        return {
          success: true,
          data,
        };
      } catch (error: any) {
        return {
          success: false,
          error: error.message,
        };
      }
    }),

  /**
   * Obtener datos de conversión por canal
   */
  getConversionByChannel: protectedProcedure.query(async () => {
    try {
      const data = [
        { channel: 'Directo', conversions: 450, rate: 4.2 },
        { channel: 'Búsqueda Orgánica', conversions: 380, rate: 3.8 },
        { channel: 'Redes Sociales', conversions: 290, rate: 2.9 },
        { channel: 'Email', conversions: 210, rate: 5.1 },
        { channel: 'Publicidad', conversions: 180, rate: 2.1 },
      ];

      return {
        success: true,
        data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }),

  /**
   * Obtener datos de productos más vendidos
   */
  getTopProducts: protectedProcedure
    .input(
      z.object({
        limit: z.number().default(10),
      }),
    )
    .query(async ({ input }) => {
      try {
        const products = [
          { name: 'Plan Pro Anual', sales: 320, revenue: 9600 },
          { name: 'Plan Starter Mensual', sales: 450, revenue: 4500 },
          { name: 'Plan Premium Anual', sales: 180, revenue: 7200 },
          { name: 'Add-on: Usuarios Extra', sales: 290, revenue: 2900 },
          { name: 'Plan Enterprise', sales: 45, revenue: 13500 },
          { name: 'Soporte Premium', sales: 120, revenue: 1800 },
          { name: 'Integración API', sales: 85, revenue: 2550 },
          { name: 'Capacitación Personalizada', sales: 30, revenue: 3000 },
        ];

        return {
          success: true,
          data: products.slice(0, input.limit),
        };
      } catch (error: any) {
        return {
          success: false,
          error: error.message,
        };
      }
    }),

  /**
   * Obtener datos de suscripciones activas por plan
   */
  getSubscriptionsByPlan: protectedProcedure.query(async () => {
    try {
      const data = [
        { plan: 'Free', count: 2450, percentage: 45 },
        { plan: 'Starter', count: 1800, percentage: 33 },
        { plan: 'Pro', count: 900, percentage: 16 },
        { plan: 'Enterprise', count: 250, percentage: 6 },
      ];

      return {
        success: true,
        data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }),

  /**
   * Obtener datos de retención de clientes
   */
  getRetentionRate: protectedProcedure.query(async () => {
    try {
      const data = [];

      for (let month = 0; month < 12; month++) {
        const monthName = new Date(2026, month).toLocaleString('es-ES', {
          month: 'short',
        });
        const retention = 85 - month * 2 + Math.random() * 5;

        data.push({
          month: monthName,
          retention: Math.round(retention * 100) / 100,
        });
      }

      return {
        success: true,
        data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }),

  /**
   * Obtener datos de valor de vida del cliente (LTV)
   */
  getCustomerLTV: protectedProcedure.query(async () => {
    try {
      const data = [
        { segment: 'Free', ltv: 0, avgLifetime: 2.5 },
        { segment: 'Starter', ltv: 240, avgLifetime: 8 },
        { segment: 'Pro', ltv: 1200, avgLifetime: 12 },
        { segment: 'Enterprise', ltv: 8500, avgLifetime: 24 },
      ];

      return {
        success: true,
        data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }),

  /**
   * Obtener datos de embudo de conversión
   */
  getConversionFunnel: protectedProcedure.query(async () => {
    try {
      const data = [
        { stage: 'Visitantes', count: 125000, percentage: 100 },
        { stage: 'Registrados', count: 8750, percentage: 7 },
        { stage: 'Prueba Iniciada', count: 4375, percentage: 3.5 },
        { stage: 'Clientes Pagos', count: 1312, percentage: 1.05 },
        { stage: 'Clientes Activos', count: 1050, percentage: 0.84 },
      ];

      return {
        success: true,
        data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }),

  /**
   * Obtener datos de ingresos recurrentes vs únicos
   */
  getRecurringVsOneTime: protectedProcedure
    .input(
      z.object({
        months: z.number().default(12),
      }),
    )
    .query(async ({ input }) => {
      try {
        const data = [];

        for (let i = 0; i < input.months; i++) {
          const date = new Date();
          date.setMonth(date.getMonth() - (input.months - 1 - i));
          const monthName = date.toLocaleString('es-ES', {
            month: 'short',
            year: 'numeric',
          });

          const recurring = 8000 + Math.random() * 2000;
          const oneTime = 3000 + Math.random() * 2000;

          data.push({
            month: monthName,
            recurring: Math.round(recurring),
            oneTime: Math.round(oneTime),
          });
        }

        return {
          success: true,
          data,
        };
      } catch (error: any) {
        return {
          success: false,
          error: error.message,
        };
      }
    }),

  /**
   * Obtener datos de tasa de cancelación
   */
  getChurnRate: protectedProcedure.query(async () => {
    try {
      const data = [];

      for (let month = 0; month < 12; month++) {
        const monthName = new Date(2026, month).toLocaleString('es-ES', {
          month: 'short',
        });
        const churn = 2 + Math.random() * 2;

        data.push({
          month: monthName,
          churnRate: churn.toFixed(2),
          cancellations: Math.floor(Math.random() * 50),
        });
      }

      return {
        success: true,
        data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }),

  /**
   * Obtener datos de métodos de pago más utilizados
   */
  getPaymentMethods: protectedProcedure.query(async () => {
    try {
      const data = [
        { method: 'Tarjeta de Crédito', count: 680, percentage: 55 },
        { method: 'Tarjeta de Débito', count: 340, percentage: 27 },
        { method: 'PayPal', count: 150, percentage: 12 },
        { method: 'Transferencia Bancaria', count: 50, percentage: 4 },
        { method: 'Criptomonedas', count: 30, percentage: 2 },
      ];

      return {
        success: true,
        data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }),

  /**
   * Exportar datos de análisis a CSV
   */
  exportAnalytics: protectedProcedure
    .input(
      z.object({
        dataType: z.enum(['revenue', 'conversions', 'products', 'subscriptions']),
        format: z.enum(['csv', 'json']).default('csv'),
      }),
    )
    .query(async ({ input }) => {
      try {
        const timestamp = new Date().toISOString().split('T')[0];
        const filename = `analytics_${input.dataType}_${timestamp}.${input.format === 'csv' ? 'csv' : 'json'}`;

        return {
          success: true,
          data: {
            filename,
            url: `/api/export/${filename}`,
            format: input.format,
            message: 'Exportación lista para descargar',
          },
        };
      } catch (error: any) {
        return {
          success: false,
          error: error.message,
        };
      }
    }),
});
