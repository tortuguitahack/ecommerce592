/**
 * PÁGINA DE ANÁLISIS DE PAGOS
 * Dashboard completo con gráficos en tiempo real de ingresos, conversiones y métricas
 */

import React, { useState, useEffect } from 'react';
import { trpc } from '@/lib/trpc';
import {
  RevenueChart,
  ConversionChart,
  TopProductsChart,
  SubscriptionChart,
  RetentionChart,
  FunnelChart,
  RecurringChart,
  ChurnChart,
  PaymentMethodsChart,
  MetricCard,
} from '@/components/AnalyticsCharts';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Loader2, Download, RefreshCw, Calendar } from 'lucide-react';

export default function Analytics() {
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Queries para obtener datos de análisis
  const summaryQuery = trpc.analytics.getSummary.useQuery();
  const revenueQuery = trpc.analytics.getRevenueByDay.useQuery({
    days: timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90,
  });
  const conversionQuery = trpc.analytics.getConversionByChannel.useQuery();
  const topProductsQuery = trpc.analytics.getTopProducts.useQuery({ limit: 8 });
  const subscriptionsQuery = trpc.analytics.getSubscriptionsByPlan.useQuery();
  const retentionQuery = trpc.analytics.getRetentionRate.useQuery();
  const funnelQuery = trpc.analytics.getConversionFunnel.useQuery();
  const recurringQuery = trpc.analytics.getRecurringVsOneTime.useQuery({ months: 12 });
  const churnQuery = trpc.analytics.getChurnRate.useQuery();
  const paymentMethodsQuery = trpc.analytics.getPaymentMethods.useQuery();

  // Auto-refresh cada 5 minutos
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      summaryQuery.refetch();
      revenueQuery.refetch();
      conversionQuery.refetch();
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [autoRefresh]);

  const handleRefresh = () => {
    summaryQuery.refetch();
    revenueQuery.refetch();
    conversionQuery.refetch();
    topProductsQuery.refetch();
    subscriptionsQuery.refetch();
    retentionQuery.refetch();
    funnelQuery.refetch();
    recurringQuery.refetch();
    churnQuery.refetch();
    paymentMethodsQuery.refetch();
  };

  const handleExport = (format: 'csv' | 'json') => {
    console.log(`Exportando en formato ${format}`);
  };

  const isLoading =
    summaryQuery.isLoading ||
    revenueQuery.isLoading ||
    conversionQuery.isLoading ||
    topProductsQuery.isLoading;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-white mb-2">Panel de Análisis</h1>
        <p className="text-slate-400">Visualiza tus ingresos, conversiones y métricas en tiempo real</p>
      </div>

      {/* Controles */}
      <div className="flex gap-4 mb-8 flex-wrap">
        <div className="flex gap-2">
          <Button
            variant={timeRange === '7d' ? 'default' : 'outline'}
            onClick={() => setTimeRange('7d')}
            className="gap-2"
          >
            <Calendar className="w-4 h-4" />
            Últimos 7 días
          </Button>
          <Button
            variant={timeRange === '30d' ? 'default' : 'outline'}
            onClick={() => setTimeRange('30d')}
          >
            Últimos 30 días
          </Button>
          <Button
            variant={timeRange === '90d' ? 'default' : 'outline'}
            onClick={() => setTimeRange('90d')}
          >
            Últimos 90 días
          </Button>
        </div>

        <div className="flex gap-2 ml-auto">
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={isLoading}
            className="gap-2"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            Actualizar
          </Button>

          <Button
            variant="outline"
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={autoRefresh ? 'bg-blue-500/20 border-blue-500' : ''}
          >
            {autoRefresh ? '🔄 Auto' : '⏸ Manual'}
          </Button>

          <Button variant="outline" onClick={() => handleExport('csv')} className="gap-2">
            <Download className="w-4 h-4" />
            Exportar CSV
          </Button>
        </div>
      </div>

      {/* Métricas Principales */}
      {summaryQuery.data?.success && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <MetricCard
            title="Ingresos Totales"
            value={`$${summaryQuery.data.data.totalRevenue.toLocaleString('es-ES', {
              minimumFractionDigits: 2,
            })}`}
            change={12.5}
            color="blue"
          />
          <MetricCard
            title="Transacciones"
            value={summaryQuery.data.data.totalTransactions.toLocaleString()}
            change={8.2}
            color="green"
          />
          <MetricCard
            title="Tasa de Conversión"
            value={`${summaryQuery.data.data.conversionRate.toFixed(2)}%`}
            change={-2.1}
            color="yellow"
          />
          <MetricCard
            title="Valor Promedio"
            value={`$${summaryQuery.data.data.averageOrderValue.toFixed(2)}`}
            change={5.3}
            color="blue"
          />
        </div>
      )}

      {/* Métricas de Suscripción */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
        <MetricCard
          title="Suscripciones Activas"
          value={summaryQuery.data?.data.activeSubscriptions || 0}
          change={15.7}
          color="green"
        />
        <MetricCard
          title="Ingresos Recurrentes"
          value={`$${(summaryQuery.data?.data.monthlyRecurringRevenue || 0).toLocaleString()}`}
          change={22.3}
          color="blue"
        />
        <MetricCard
          title="Valor de Vida (LTV)"
          value="$1,240"
          change={18.5}
          color="green"
        />
      </div>

      {/* Gráficos Principales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {revenueQuery.data?.success && (
          <RevenueChart data={revenueQuery.data.data} title="Ingresos por Día" />
        )}
        {conversionQuery.data?.success && (
          <ConversionChart data={conversionQuery.data.data} title="Conversión por Canal" />
        )}
      </div>

      {/* Productos y Suscripciones */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {topProductsQuery.data?.success && (
          <TopProductsChart data={topProductsQuery.data.data} />
        )}
        {subscriptionsQuery.data?.success && (
          <SubscriptionChart data={subscriptionsQuery.data.data} />
        )}
      </div>

      {/* Embudo de Conversión */}
      {funnelQuery.data?.success && (
        <Card className="p-6 mb-8">
          <FunnelChart data={funnelQuery.data.data} />
        </Card>
      )}

      {/* Análisis Avanzado */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {recurringQuery.data?.success && (
          <RecurringChart data={recurringQuery.data.data} />
        )}
        {retentionQuery.data?.success && (
          <RetentionChart data={retentionQuery.data.data} />
        )}
      </div>

      {/* Más Análisis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {churnQuery.data?.success && <ChurnChart data={churnQuery.data.data} />}
        {paymentMethodsQuery.data?.success && (
          <PaymentMethodsChart data={paymentMethodsQuery.data.data} />
        )}
      </div>

      {/* Footer */}
      <div className="mt-12 text-center text-slate-400 text-sm">
        <p>
          Última actualización:{' '}
          {new Date().toLocaleString('es-ES', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </p>
      </div>
    </div>
  );
}
