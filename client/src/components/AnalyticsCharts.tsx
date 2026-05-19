/**
 * COMPONENTES DE GRÁFICOS PARA ANÁLISIS
 * Componentes reutilizables con Recharts para visualizar datos de pagos y conversiones
 */

import React from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
  ComposedChart,
} from 'recharts';
import { Card } from '@/components/ui/card';

const COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

interface RevenueChartProps {
  data: Array<{
    date: string;
    revenue: number;
    transactions: number;
    conversionRate: string;
  }>;
  title?: string;
}

export const RevenueChart: React.FC<RevenueChartProps> = ({ data, title = 'Ingresos Diarios' }) => {
  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">{title}</h3>
      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" />
          <YAxis />
          <Tooltip formatter={(value) => `$${value.toFixed(2)}`} />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="#3b82f6"
            fillOpacity={1}
            fill="url(#colorRevenue)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </Card>
  );
};

interface ConversionChartProps {
  data: Array<{
    channel: string;
    conversions: number;
    rate: number;
  }>;
  title?: string;
}

export const ConversionChart: React.FC<ConversionChartProps> = ({
  data,
  title = 'Conversión por Canal',
}) => {
  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">{title}</h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="channel" />
          <YAxis yAxisId="left" />
          <YAxis yAxisId="right" orientation="right" />
          <Tooltip />
          <Legend />
          <Bar yAxisId="left" dataKey="conversions" fill="#3b82f6" name="Conversiones" />
          <Bar yAxisId="right" dataKey="rate" fill="#10b981" name="Tasa (%)" />
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
};

interface TopProductsChartProps {
  data: Array<{
    name: string;
    sales: number;
    revenue: number;
  }>;
  title?: string;
}

export const TopProductsChart: React.FC<TopProductsChartProps> = ({
  data,
  title = 'Productos Más Vendidos',
}) => {
  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">{title}</h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} layout="vertical">
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" />
          <YAxis dataKey="name" type="category" width={150} />
          <Tooltip formatter={(value) => `$${value.toFixed(2)}`} />
          <Legend />
          <Bar dataKey="revenue" fill="#3b82f6" name="Ingresos" />
          <Bar dataKey="sales" fill="#10b981" name="Ventas" />
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
};

interface SubscriptionChartProps {
  data: Array<{
    plan: string;
    count: number;
    percentage: number;
  }>;
  title?: string;
}

export const SubscriptionChart: React.FC<SubscriptionChartProps> = ({
  data,
  title = 'Suscripciones por Plan',
}) => {
  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">{title}</h3>
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ name, percentage }) => `${name} (${percentage}%)`}
            outerRadius={80}
            fill="#8884d8"
            dataKey="count"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(value) => `${value} suscriptores`} />
        </PieChart>
      </ResponsiveContainer>
    </Card>
  );
};

interface RetentionChartProps {
  data: Array<{
    month: string;
    retention: number;
  }>;
  title?: string;
}

export const RetentionChart: React.FC<RetentionChartProps> = ({
  data,
  title = 'Tasa de Retención Mensual',
}) => {
  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">{title}</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="month" />
          <YAxis domain={[0, 100]} />
          <Tooltip formatter={(value) => `${value.toFixed(2)}%`} />
          <Legend />
          <Line
            type="monotone"
            dataKey="retention"
            stroke="#10b981"
            strokeWidth={2}
            dot={{ fill: '#10b981', r: 4 }}
            activeDot={{ r: 6 }}
            name="Retención (%)"
          />
        </LineChart>
      </ResponsiveContainer>
    </Card>
  );
};

interface FunnelChartProps {
  data: Array<{
    stage: string;
    count: number;
    percentage: number;
  }>;
  title?: string;
}

export const FunnelChart: React.FC<FunnelChartProps> = ({
  data,
  title = 'Embudo de Conversión',
}) => {
  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">{title}</h3>
      <div className="space-y-2">
        {data.map((stage, index) => (
          <div key={index} className="flex items-center gap-4">
            <div className="w-32 text-sm font-medium">{stage.stage}</div>
            <div className="flex-1 bg-gray-200 rounded-full h-8 overflow-hidden">
              <div
                className="bg-gradient-to-r from-blue-500 to-blue-600 h-full flex items-center justify-center text-white text-xs font-semibold"
                style={{ width: `${stage.percentage}%` }}
              >
                {stage.percentage > 5 && `${stage.percentage.toFixed(1)}%`}
              </div>
            </div>
            <div className="w-24 text-right text-sm">{stage.count.toLocaleString()}</div>
          </div>
        ))}
      </div>
    </Card>
  );
};

interface RecurringChartProps {
  data: Array<{
    month: string;
    recurring: number;
    oneTime: number;
  }>;
  title?: string;
}

export const RecurringChart: React.FC<RecurringChartProps> = ({
  data,
  title = 'Ingresos Recurrentes vs Únicos',
}) => {
  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">{title}</h3>
      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="month" />
          <YAxis />
          <Tooltip formatter={(value) => `$${value.toLocaleString()}`} />
          <Legend />
          <Area
            type="monotone"
            dataKey="recurring"
            stackId="1"
            stroke="#10b981"
            fill="#10b981"
            name="Recurrentes"
          />
          <Area
            type="monotone"
            dataKey="oneTime"
            stackId="1"
            stroke="#3b82f6"
            fill="#3b82f6"
            name="Únicos"
          />
        </AreaChart>
      </ResponsiveContainer>
    </Card>
  );
};

interface ChurnChartProps {
  data: Array<{
    month: string;
    churnRate: string;
    cancellations: number;
  }>;
  title?: string;
}

export const ChurnChart: React.FC<ChurnChartProps> = ({
  data,
  title = 'Tasa de Cancelación',
}) => {
  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">{title}</h3>
      <ResponsiveContainer width="100%" height={300}>
        <ComposedChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="month" />
          <YAxis yAxisId="left" />
          <YAxis yAxisId="right" orientation="right" />
          <Tooltip />
          <Legend />
          <Bar yAxisId="left" dataKey="cancellations" fill="#ef4444" name="Cancelaciones" />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="churnRate"
            stroke="#f59e0b"
            name="Tasa Churn (%)"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </Card>
  );
};

interface PaymentMethodsChartProps {
  data: Array<{
    method: string;
    count: number;
    percentage: number;
  }>;
  title?: string;
}

export const PaymentMethodsChart: React.FC<PaymentMethodsChartProps> = ({
  data,
  title = 'Métodos de Pago',
}) => {
  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">{title}</h3>
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ method, percentage }) => `${method} (${percentage}%)`}
            outerRadius={80}
            fill="#8884d8"
            dataKey="count"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(value) => `${value} transacciones`} />
        </PieChart>
      </ResponsiveContainer>
    </Card>
  );
};

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: number;
  icon?: React.ReactNode;
  color?: 'blue' | 'green' | 'red' | 'yellow';
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  change,
  icon,
  color = 'blue',
}) => {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
    red: 'bg-red-50 text-red-700',
    yellow: 'bg-yellow-50 text-yellow-700',
  };

  const changeColor = change && change >= 0 ? 'text-green-600' : 'text-red-600';

  return (
    <Card className={`p-6 ${colorClasses[color]}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium opacity-75">{title}</p>
          <p className="text-2xl font-bold mt-2">{value}</p>
          {change !== undefined && (
            <p className={`text-sm mt-2 ${changeColor}`}>
              {change >= 0 ? '↑' : '↓'} {Math.abs(change).toFixed(1)}% vs mes anterior
            </p>
          )}
        </div>
        {icon && <div className="text-3xl opacity-50">{icon}</div>}
      </div>
    </Card>
  );
};
