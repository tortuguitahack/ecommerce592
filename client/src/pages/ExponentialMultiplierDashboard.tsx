import { useState, useEffect } from 'react';
import { trpc } from '@/lib/trpc';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Zap, Target, Award } from 'lucide-react';

interface ProductPerformance {
  productId: string;
  title: string;
  totalPurchases: number;
  currentMultiplier: number;
  visibilityScore: number;
  estimatedMonthlyRevenue: number;
  growthTrend: 'accelerating' | 'stable' | 'declining';
}

const COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6'];

export function ExponentialMultiplierDashboard() {
  const [selectedTab, setSelectedTab] = useState('overview');
  const [selectedProduct, setSelectedProduct] = useState<string>('');
  const [simulationPurchases, setSimulationPurchases] = useState(5);
  const [currentPurchaseCount, setCurrentPurchaseCount] = useState(0);

  // Queries
  const { data: statistics, isLoading: statsLoading } = trpc.exponentialMultiplier.getStatistics.useQuery();
  const { data: topProducts, isLoading: topLoading } = trpc.exponentialMultiplier.getTopProducts.useQuery({ limit: 10 });
  const { data: productPerformance } = trpc.exponentialMultiplier.getProductPerformance.useQuery(
    { productId: selectedProduct },
    { enabled: !!selectedProduct }
  );
  const { data: simulation } = trpc.exponentialMultiplier.simulatePurchaseImpact.useQuery(
    { currentPurchaseCount, purchasesToAdd: simulationPurchases },
    { enabled: currentPurchaseCount >= 0 }
  );
  const { data: growthPotential } = trpc.exponentialMultiplier.getGrowthPotential.useQuery(
    { currentMultiplier: productPerformance?.currentMultiplier || 1.0 },
    { enabled: !!productPerformance }
  );

  // Mutations
  const processPurchase = trpc.exponentialMultiplier.processPurchase.useMutation();

  // Prepare chart data
  const multiplierChartData = Array.from({ length: 50 }, (_, i) => {
    const purchases = i;
    const multiplier = Math.pow(1.15, purchases);
    return {
      purchases,
      multiplier: parseFloat(multiplier.toFixed(2)),
      revenue: Math.min(multiplier * 9.99 * 1000 * 0.02, 100000),
    };
  });

  const topProductsChartData = (topProducts || []).map((p: ProductPerformance) => ({
    name: p.title.substring(0, 20),
    multiplier: p.currentMultiplier,
    purchases: p.totalPurchases,
    revenue: p.estimatedMonthlyRevenue,
  }));

  const growthTrendData = (topProducts || [])
    .filter((p: ProductPerformance) => p.totalPurchases > 0)
    .slice(0, 5)
    .map((p: ProductPerformance) => ({
      name: p.title.substring(0, 15),
      trend: p.growthTrend === 'accelerating' ? 3 : p.growthTrend === 'stable' ? 2 : 1,
    }));

  const categoryData = (topProducts || []).reduce(
    (acc, p: ProductPerformance) => {
      const trend = p.growthTrend;
      const existing = acc.find((item) => item.name === trend);
      if (existing) {
        existing.value++;
      } else {
        acc.push({ name: trend, value: 1 });
      }
      return acc;
    },
    [] as Array<{ name: string; value: number }>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Exponential Multiplier Dashboard</h1>
          <p className="text-slate-400">Monitor product growth and revenue multiplication</p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-300 flex items-center gap-2">
                <Zap className="w-4 h-4 text-yellow-500" />
                Total Products
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{statistics?.totalProducts || 0}</div>
              <p className="text-xs text-slate-400 mt-1">Tracked products</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-300 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-green-500" />
                Avg Multiplier
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{statistics?.averageMultiplier || '1.00'}x</div>
              <p className="text-xs text-slate-400 mt-1">Average growth</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-300 flex items-center gap-2">
                <Award className="w-4 h-4 text-purple-500" />
                Max Multiplier
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{statistics?.maxMultiplier || '1.00'}x</div>
              <p className="text-xs text-slate-400 mt-1">Highest growth</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-300 flex items-center gap-2">
                <Target className="w-4 h-4 text-blue-500" />
                Total Purchases
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{statistics?.totalPurchases || 0}</div>
              <p className="text-xs text-slate-400 mt-1">Total transactions</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
          <TabsList className="bg-slate-800 border-slate-700">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="products">Top Products</TabsTrigger>
            <TabsTrigger value="simulation">Simulation</TabsTrigger>
            <TabsTrigger value="analysis">Analysis</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Multiplier Growth Curve</CardTitle>
                <CardDescription>How multiplier increases with purchases</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={multiplierChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="purchases" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569' }}
                      labelStyle={{ color: '#f1f5f9' }}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="multiplier" stroke="#3b82f6" strokeWidth={2} name="Multiplier (x)" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Estimated Revenue Impact</CardTitle>
                <CardDescription>Monthly revenue projection based on multiplier</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={multiplierChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="purchases" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569' }}
                      labelStyle={{ color: '#f1f5f9' }}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} name="Revenue ($)" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Top Products Tab */}
          <TabsContent value="products" className="space-y-6">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Top 10 Products by Multiplier</CardTitle>
                <CardDescription>Products with highest growth multipliers</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={topProductsChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569' }}
                      labelStyle={{ color: '#f1f5f9' }}
                    />
                    <Legend />
                    <Bar dataKey="multiplier" fill="#3b82f6" name="Multiplier (x)" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {topProducts?.slice(0, 6).map((product: ProductPerformance) => (
                <Card key={product.productId} className="bg-slate-800 border-slate-700 cursor-pointer hover:border-slate-600" onClick={() => setSelectedProduct(product.productId)}>
                  <CardHeader>
                    <CardTitle className="text-sm text-white truncate">{product.title}</CardTitle>
                    <CardDescription className="text-xs">{product.productId}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Multiplier:</span>
                      <span className="text-white font-bold">{product.currentMultiplier.toFixed(2)}x</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Purchases:</span>
                      <span className="text-white font-bold">{product.totalPurchases}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Trend:</span>
                      <span className={`font-bold ${product.growthTrend === 'accelerating' ? 'text-green-500' : product.growthTrend === 'stable' ? 'text-yellow-500' : 'text-red-500'}`}>
                        {product.growthTrend}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Simulation Tab */}
          <TabsContent value="simulation" className="space-y-6">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Purchase Impact Simulator</CardTitle>
                <CardDescription>Simulate how additional purchases affect multiplier</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-slate-300 mb-2 block">Current Purchase Count</label>
                    <Input
                      type="number"
                      value={currentPurchaseCount}
                      onChange={(e) => setCurrentPurchaseCount(parseInt(e.target.value) || 0)}
                      className="bg-slate-700 border-slate-600 text-white"
                      min="0"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-slate-300 mb-2 block">Additional Purchases</label>
                    <Input
                      type="number"
                      value={simulationPurchases}
                      onChange={(e) => setSimulationPurchases(parseInt(e.target.value) || 1)}
                      className="bg-slate-700 border-slate-600 text-white"
                      min="1"
                    />
                  </div>
                </div>

                {simulation && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card className="bg-slate-700 border-slate-600">
                      <CardContent className="pt-4">
                        <div className="text-2xl font-bold text-blue-400">{simulation.currentMultiplier.toFixed(2)}x</div>
                        <p className="text-xs text-slate-400">Current Multiplier</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-slate-700 border-slate-600">
                      <CardContent className="pt-4">
                        <div className="text-2xl font-bold text-green-400">{simulation.projectedMultiplier.toFixed(2)}x</div>
                        <p className="text-xs text-slate-400">Projected Multiplier</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-slate-700 border-slate-600">
                      <CardContent className="pt-4">
                        <div className="text-2xl font-bold text-yellow-400">{simulation.multiplierIncrease.toFixed(2)}x</div>
                        <p className="text-xs text-slate-400">Increase</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-slate-700 border-slate-600">
                      <CardContent className="pt-4">
                        <div className="text-2xl font-bold text-purple-400">${simulation.revenueImpact.toFixed(0)}</div>
                        <p className="text-xs text-slate-400">Revenue Impact</p>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analysis Tab */}
          <TabsContent value="analysis" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-slate-800 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-white">Growth Trend Distribution</CardTitle>
                  <CardDescription>Products by growth trend</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value }) => `${name}: ${value}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {categoryData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569' }}
                        labelStyle={{ color: '#f1f5f9' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {productPerformance && (
                <Card className="bg-slate-800 border-slate-700">
                  <CardHeader>
                    <CardTitle className="text-white">Product Details</CardTitle>
                    <CardDescription>{productPerformance.title}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <label className="text-sm text-slate-400">Multiplier</label>
                      <div className="text-2xl font-bold text-blue-400">{productPerformance.currentMultiplier.toFixed(2)}x</div>
                    </div>
                    <div>
                      <label className="text-sm text-slate-400">Total Purchases</label>
                      <div className="text-2xl font-bold text-green-400">{productPerformance.totalPurchases}</div>
                    </div>
                    <div>
                      <label className="text-sm text-slate-400">Visibility Score</label>
                      <div className="text-2xl font-bold text-yellow-400">{productPerformance.visibilityScore.toFixed(1)}/100</div>
                    </div>
                    <div>
                      <label className="text-sm text-slate-400">Monthly Revenue</label>
                      <div className="text-2xl font-bold text-purple-400">${productPerformance.estimatedMonthlyRevenue.toFixed(0)}</div>
                    </div>
                    {growthPotential && (
                      <>
                        <div>
                          <label className="text-sm text-slate-400">Next Level</label>
                          <div className="text-lg font-bold text-white">{growthPotential.nextLevel.toFixed(1)}x</div>
                          <p className="text-xs text-slate-500">{growthPotential.purchasesNeeded} purchases needed</p>
                        </div>
                        <Button className="w-full bg-blue-600 hover:bg-blue-700">
                          {growthPotential.estimatedTimeToNextLevel}
                        </Button>
                      </>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
