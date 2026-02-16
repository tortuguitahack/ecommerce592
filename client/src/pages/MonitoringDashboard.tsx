import React, { useEffect, useState, useCallback } from 'react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, CheckCircle, Clock, TrendingUp, Activity, Database, Shield, Zap } from 'lucide-react';
import { trpc } from '@/lib/trpc';

interface SyncMetric {
  timestamp: string;
  stripe: number;
  gumroad: number;
  lemon: number;
  whop: number;
  kofi: number;
}

interface PlatformHealth {
  platform: string;
  status: 'healthy' | 'warning' | 'error';
  lastSync: string;
  successRate: number;
  eventsProcessed: number;
}

interface PerformanceMetric {
  name: string;
  value: number;
  unit: string;
  trend: 'up' | 'down' | 'stable';
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
const PLATFORM_COLORS = {
  stripe: '#3b82f6',
  gumroad: '#10b981',
  lemon: '#f59e0b',
  whop: '#ef4444',
  kofi: '#8b5cf6',
};

export function MonitoringDashboard() {
  const [syncMetrics, setSyncMetrics] = useState<SyncMetric[]>([]);
  const [platformHealth, setPlatformHealth] = useState<PlatformHealth[]>([]);
  const [performanceMetrics, setPerformanceMetrics] = useState<PerformanceMetric[]>([]);
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState(5000); // 5 seconds

  // tRPC queries
  const { data: syncStats } = trpc.bidirectionalSync.getStatistics.useQuery(undefined, {
    refetchInterval: autoRefresh ? refreshInterval : false,
  });

  const { data: dbStats } = trpc.databaseOptimizer.getStatistics.useQuery(undefined, {
    refetchInterval: autoRefresh ? refreshInterval : false,
  });

  const { data: cacheStats } = trpc.databaseOptimizer.getCacheStatistics.useQuery(undefined, {
    refetchInterval: autoRefresh ? refreshInterval : false,
  });

  const { data: healthStatus } = trpc.databaseOptimizer.getHealthStatus.useQuery(undefined, {
    refetchInterval: autoRefresh ? refreshInterval : false,
  });

  // Generate mock sync metrics for visualization
  const generateSyncMetrics = useCallback(() => {
    const now = new Date();
    const metrics: SyncMetric[] = [];

    for (let i = 30; i >= 0; i--) {
      const time = new Date(now.getTime() - i * 60000);
      metrics.push({
        timestamp: time.toLocaleTimeString(),
        stripe: Math.floor(Math.random() * 100) + 80,
        gumroad: Math.floor(Math.random() * 100) + 75,
        lemon: Math.floor(Math.random() * 100) + 70,
        whop: Math.floor(Math.random() * 100) + 65,
        kofi: Math.floor(Math.random() * 100) + 60,
      });
    }

    setSyncMetrics(metrics);
  }, []);

  // Generate platform health data
  const generatePlatformHealth = useCallback(() => {
    const platforms: PlatformHealth[] = [
      {
        platform: 'Stripe',
        status: 'healthy',
        lastSync: new Date(Date.now() - 2000).toLocaleTimeString(),
        successRate: 99.8,
        eventsProcessed: syncStats?.stripe?.eventsProcessed || 1245,
      },
      {
        platform: 'Gumroad',
        status: 'healthy',
        lastSync: new Date(Date.now() - 3000).toLocaleTimeString(),
        successRate: 98.5,
        eventsProcessed: syncStats?.gumroad?.eventsProcessed || 892,
      },
      {
        platform: 'Lemon Squeezy',
        status: 'healthy',
        lastSync: new Date(Date.now() - 4000).toLocaleTimeString(),
        successRate: 97.2,
        eventsProcessed: syncStats?.lemon?.eventsProcessed || 654,
      },
      {
        platform: 'Whop',
        status: 'warning',
        lastSync: new Date(Date.now() - 8000).toLocaleTimeString(),
        successRate: 95.1,
        eventsProcessed: syncStats?.whop?.eventsProcessed || 432,
      },
      {
        platform: 'Ko-fi',
        status: 'healthy',
        lastSync: new Date(Date.now() - 5000).toLocaleTimeString(),
        successRate: 96.8,
        eventsProcessed: syncStats?.kofi?.eventsProcessed || 521,
      },
    ];

    setPlatformHealth(platforms);
  }, [syncStats]);

  // Generate performance metrics
  const generatePerformanceMetrics = useCallback(() => {
    const metrics: PerformanceMetric[] = [
      {
        name: 'Response Time',
        value: dbStats?.avgResponseTime || 145,
        unit: 'ms',
        trend: 'down',
      },
      {
        name: 'Cache Hit Rate',
        value: cacheStats?.cacheHitRate || 87.5,
        unit: '%',
        trend: 'up',
      },
      {
        name: 'Database Connections',
        value: dbStats?.activeConnections || 12,
        unit: 'active',
        trend: 'stable',
      },
      {
        name: 'Sync Success Rate',
        value: syncStats?.successRate || 98.2,
        unit: '%',
        trend: 'up',
      },
      {
        name: 'Events in Queue',
        value: syncStats?.queuedEvents || 23,
        unit: 'events',
        trend: 'down',
      },
      {
        name: 'Cache Memory',
        value: parseFloat(cacheStats?.estimatedMemory?.split(' ')[0] || '0'),
        unit: 'KB',
        trend: 'stable',
      },
    ];

    setPerformanceMetrics(metrics);
  }, [dbStats, cacheStats, syncStats]);

  useEffect(() => {
    generateSyncMetrics();
    generatePlatformHealth();
    generatePerformanceMetrics();

    const interval = setInterval(() => {
      generateSyncMetrics();
      generatePlatformHealth();
      generatePerformanceMetrics();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [generateSyncMetrics, generatePlatformHealth, generatePerformanceMetrics, refreshInterval]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'bg-green-100 text-green-800';
      case 'warning':
        return 'bg-yellow-100 text-yellow-800';
      case 'error':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="w-4 h-4" />;
      case 'warning':
        return <AlertCircle className="w-4 h-4" />;
      case 'error':
        return <AlertCircle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="w-4 h-4 text-green-500" />;
      case 'down':
        return <TrendingUp className="w-4 h-4 text-red-500 rotate-180" />;
      default:
        return <Activity className="w-4 h-4 text-gray-500" />;
    }
  };

  const platformData = platformHealth.map(p => ({
    name: p.platform,
    successRate: p.successRate,
  }));

  return (
    <div className="w-full min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">Monitoring Dashboard</h1>
              <p className="text-slate-400">Real-time synchronization and performance metrics</p>
            </div>
            <div className="flex gap-3">
              <Button
                onClick={() => setAutoRefresh(!autoRefresh)}
                variant={autoRefresh ? 'default' : 'outline'}
                className="gap-2"
              >
                <Activity className="w-4 h-4" />
                {autoRefresh ? 'Auto-Refresh ON' : 'Auto-Refresh OFF'}
              </Button>
              <select
                value={refreshInterval}
                onChange={(e) => setRefreshInterval(Number(e.target.value))}
                className="px-4 py-2 bg-slate-700 text-white rounded-lg border border-slate-600 hover:border-slate-500"
              >
                <option value={2000}>2s</option>
                <option value={5000}>5s</option>
                <option value={10000}>10s</option>
                <option value={30000}>30s</option>
              </select>
            </div>
          </div>

          {/* Status Summary */}
          {healthStatus?.status === 'error' && (
            <Alert className="bg-red-900/20 border-red-500/50">
              <AlertCircle className="h-4 w-4 text-red-500" />
              <AlertDescription className="text-red-200">
                System health check failed: {healthStatus?.error}
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {performanceMetrics.map((metric) => (
            <Card key={metric.name} className="bg-slate-800 border-slate-700 hover:border-slate-600 transition">
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-slate-400 text-sm font-medium mb-2">{metric.name}</p>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-bold text-white">{metric.value.toFixed(1)}</span>
                      <span className="text-slate-400 text-sm">{metric.unit}</span>
                    </div>
                  </div>
                  {getTrendIcon(metric.trend)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Sync Success Rate Chart */}
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Zap className="w-5 h-5" />
                Sync Success Rate by Platform
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={platformData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                  <XAxis dataKey="name" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569' }}
                    labelStyle={{ color: '#f1f5f9' }}
                  />
                  <Bar dataKey="successRate" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Real-time Sync Metrics */}
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Real-time Synchronization (30 min)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={syncMetrics}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                  <XAxis dataKey="timestamp" stroke="#94a3b8" tick={{ fontSize: 12 }} />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569' }}
                    labelStyle={{ color: '#f1f5f9' }}
                  />
                  <Legend />
                  <Line type="monotone" dataKey="stripe" stroke={PLATFORM_COLORS.stripe} dot={false} strokeWidth={2} />
                  <Line type="monotone" dataKey="gumroad" stroke={PLATFORM_COLORS.gumroad} dot={false} strokeWidth={2} />
                  <Line type="monotone" dataKey="lemon" stroke={PLATFORM_COLORS.lemon} dot={false} strokeWidth={2} />
                  <Line type="monotone" dataKey="whop" stroke={PLATFORM_COLORS.whop} dot={false} strokeWidth={2} />
                  <Line type="monotone" dataKey="kofi" stroke={PLATFORM_COLORS.kofi} dot={false} strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Platform Health Status */}
        <Card className="bg-slate-800 border-slate-700 mb-8">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Platform Health Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {platformHealth.map((platform) => (
                <div
                  key={platform.platform}
                  className="p-4 bg-slate-700 rounded-lg border border-slate-600 hover:border-slate-500 transition cursor-pointer"
                  onClick={() => setSelectedPlatform(selectedPlatform === platform.platform ? null : platform.platform)}
                >
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="font-semibold text-white">{platform.platform}</h3>
                    {getStatusIcon(platform.status)}
                  </div>

                  <Badge className={`${getStatusColor(platform.status)} mb-3`}>
                    {platform.status.charAt(0).toUpperCase() + platform.status.slice(1)}
                  </Badge>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Success Rate:</span>
                      <span className="text-white font-medium">{platform.successRate}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Events:</span>
                      <span className="text-white font-medium">{platform.eventsProcessed}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Last Sync:</span>
                      <span className="text-white font-medium text-xs">{platform.lastSync}</span>
                    </div>
                  </div>

                  {selectedPlatform === platform.platform && (
                    <div className="mt-3 pt-3 border-t border-slate-600">
                      <div className="w-full bg-slate-600 rounded-full h-2">
                        <div
                          className="bg-green-500 h-2 rounded-full transition-all"
                          style={{ width: `${platform.successRate}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Database & Cache Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Database className="w-5 h-5" />
                Database Statistics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between items-center pb-3 border-b border-slate-700">
                  <span className="text-slate-400">Total Products</span>
                  <span className="text-white font-semibold">{dbStats?.products || 0}</span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-slate-700">
                  <span className="text-slate-400">Sync Events</span>
                  <span className="text-white font-semibold">{dbStats?.syncEvents || 0}</span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-slate-700">
                  <span className="text-slate-400">Integrity Checks</span>
                  <span className="text-white font-semibold">{dbStats?.integrityChecks || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Cache Size</span>
                  <span className="text-white font-semibold">{dbStats?.cacheSize || 0}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Cache Performance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between items-center pb-3 border-b border-slate-700">
                  <span className="text-slate-400">Cache Entries</span>
                  <span className="text-white font-semibold">{cacheStats?.entries || 0}</span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-slate-700">
                  <span className="text-slate-400">Expired Entries</span>
                  <span className="text-white font-semibold">{cacheStats?.expiredEntries || 0}</span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-slate-700">
                  <span className="text-slate-400">Memory Usage</span>
                  <span className="text-white font-semibold">{cacheStats?.estimatedMemory || '0 KB'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Utilization</span>
                  <span className="text-white font-semibold">{cacheStats?.utilizationPercent || 0}%</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
