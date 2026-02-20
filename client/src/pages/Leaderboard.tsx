import React, { useState, useMemo } from 'react';
import { trpc } from '@/lib/trpc';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

export default function Leaderboard() {
  const [sortBy, setSortBy] = useState<'multiplier' | 'purchases' | 'revenue' | 'trend'>('multiplier');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  const [page, setPage] = useState(0);

  const { data: leaderboardData, isLoading } = trpc.leaderboard.getTop100.useQuery({
    limit: 100,
    offset: page * 100,
    sortBy,
  });

  const { data: statsData } = trpc.leaderboard.getStatistics.useQuery();

  const { data: badgesData } = trpc.leaderboard.getBadges.useQuery();

  const { data: searchResults } = trpc.leaderboard.search.useQuery(
    { query: searchQuery, limit: 10 },
    { enabled: searchQuery.length > 0 }
  );

  const { data: categoryProducts } = trpc.leaderboard.getByCategory.useQuery(
    { category: selectedCategory, limit: 50 },
    { enabled: selectedCategory !== 'all' }
  );

  const { data: levelProducts } = trpc.leaderboard.getByLevel.useQuery(
    { level: selectedLevel as any, limit: 50 },
    { enabled: selectedLevel !== 'all' }
  );

  const { data: trendingProducts } = trpc.leaderboard.getTrending.useQuery({
    limit: 20,
  });

  // Prepare data for charts
  const chartData = useMemo(() => {
    if (!leaderboardData?.products) return [];
    return leaderboardData.products.slice(0, 20).map((p) => ({
      name: p.title.substring(0, 20),
      multiplier: p.multiplier,
      revenue: p.estimatedMonthlyRevenue,
      purchases: p.purchaseCount,
    }));
  }, [leaderboardData]);

  const categoryDistribution = useMemo(() => {
    if (!leaderboardData?.products) return [];
    const categories: Record<string, number> = {};
    leaderboardData.products.forEach((p) => {
      categories[p.category] = (categories[p.category] || 0) + 1;
    });
    return Object.entries(categories).map(([name, value]) => ({
      name,
      value,
    }));
  }, [leaderboardData]);

  const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'];

  const displayProducts = useMemo(() => {
    if (searchQuery.length > 0) {
      return searchResults || [];
    }
    if (selectedCategory !== 'all') {
      return categoryProducts || [];
    }
    if (selectedLevel !== 'all') {
      return levelProducts || [];
    }
    return leaderboardData?.products || [];
  }, [searchQuery, selectedCategory, selectedLevel, searchResults, categoryProducts, levelProducts, leaderboardData]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">🏆 Product Leaderboard</h1>
          <p className="text-slate-400">Top 100 products ranked by exponential multiplier and growth metrics</p>
        </div>

        {/* Statistics Cards */}
        {statsData && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <Card className="bg-slate-800 border-slate-700 p-6">
              <div className="text-slate-400 text-sm mb-2">Total Products</div>
              <div className="text-3xl font-bold text-white">{statsData.totalProducts?.toLocaleString()}</div>
            </Card>
            <Card className="bg-slate-800 border-slate-700 p-6">
              <div className="text-slate-400 text-sm mb-2">Average Multiplier</div>
              <div className="text-3xl font-bold text-blue-400">{statsData.averageMultiplier?.toFixed(2)}x</div>
            </Card>
            <Card className="bg-slate-800 border-slate-700 p-6">
              <div className="text-slate-400 text-sm mb-2">Max Multiplier</div>
              <div className="text-3xl font-bold text-purple-400">{statsData.maxMultiplier?.toFixed(2)}x</div>
            </Card>
            <Card className="bg-slate-800 border-slate-700 p-6">
              <div className="text-slate-400 text-sm mb-2">Total Purchases</div>
              <div className="text-3xl font-bold text-green-400">{statsData.totalPurchases?.toLocaleString()}</div>
            </Card>
          </div>
        )}

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Multiplier Chart */}
          <Card className="bg-slate-800 border-slate-700 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Top 20 by Multiplier</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569' }}
                  labelStyle={{ color: '#e2e8f0' }}
                />
                <Bar dataKey="multiplier" fill="#3b82f6" name="Multiplier" />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          {/* Revenue Chart */}
          <Card className="bg-slate-800 border-slate-700 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Estimated Monthly Revenue</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569' }}
                  labelStyle={{ color: '#e2e8f0' }}
                />
                <Line type="monotone" dataKey="revenue" stroke="#10b981" name="Revenue ($)" />
              </LineChart>
            </ResponsiveContainer>
          </Card>

          {/* Category Distribution */}
          <Card className="bg-slate-800 border-slate-700 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Category Distribution</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={categoryDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {categoryDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569' }}
                  labelStyle={{ color: '#e2e8f0' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </Card>

          {/* Growth Trend */}
          <Card className="bg-slate-800 border-slate-700 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Purchase Growth</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569' }}
                  labelStyle={{ color: '#e2e8f0' }}
                />
                <Line type="monotone" dataKey="purchases" stroke="#f59e0b" name="Purchases" />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        </div>

        {/* Filters and Search */}
        <Card className="bg-slate-800 border-slate-700 p-6 mb-8">
          <h3 className="text-lg font-semibold text-white mb-4">Filters & Search</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm text-slate-400 mb-2 block">Search Products</label>
              <Input
                placeholder="Search by title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white"
              />
            </div>
            <div>
              <label className="text-sm text-slate-400 mb-2 block">Sort By</label>
              <Select value={sortBy} onValueChange={(v: any) => setSortBy(v)}>
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="multiplier">Multiplier</SelectItem>
                  <SelectItem value="purchases">Purchases</SelectItem>
                  <SelectItem value="revenue">Revenue</SelectItem>
                  <SelectItem value="trend">Trend</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm text-slate-400 mb-2 block">Category</label>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="service">Service</SelectItem>
                  <SelectItem value="product">Product</SelectItem>
                  <SelectItem value="workflow">Workflow</SelectItem>
                  <SelectItem value="template">Template</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm text-slate-400 mb-2 block">Level</label>
              <Select value={selectedLevel} onValueChange={setSelectedLevel}>
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="all">All Levels</SelectItem>
                  <SelectItem value="starter">Starter</SelectItem>
                  <SelectItem value="ready">Ready</SelectItem>
                  <SelectItem value="advanced">Advanced</SelectItem>
                  <SelectItem value="expert">Expert</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue="top100" className="w-full">
          <TabsList className="bg-slate-800 border-slate-700 mb-6">
            <TabsTrigger value="top100">Top 100</TabsTrigger>
            <TabsTrigger value="trending">Trending</TabsTrigger>
            <TabsTrigger value="badges">Badges Info</TabsTrigger>
          </TabsList>

          {/* Top 100 Table */}
          <TabsContent value="top100">
            <Card className="bg-slate-800 border-slate-700 overflow-hidden">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-slate-700">
                    <TableRow className="border-slate-600">
                      <TableHead className="text-slate-300">Rank</TableHead>
                      <TableHead className="text-slate-300">Product</TableHead>
                      <TableHead className="text-slate-300 text-right">Multiplier</TableHead>
                      <TableHead className="text-slate-300 text-right">Purchases</TableHead>
                      <TableHead className="text-slate-300 text-right">Monthly Revenue</TableHead>
                      <TableHead className="text-slate-300">Trend</TableHead>
                      <TableHead className="text-slate-300">Badges</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-slate-400">
                          Loading leaderboard...
                        </TableCell>
                      </TableRow>
                    ) : displayProducts.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-slate-400">
                          No products found
                        </TableCell>
                      </TableRow>
                    ) : (
                      displayProducts.map((product: any) => (
                        <TableRow key={product.productId} className="border-slate-700 hover:bg-slate-700/50">
                          <TableCell className="text-white font-bold">#{product.rank}</TableCell>
                          <TableCell className="text-white">
                            <div className="font-semibold">{product.title}</div>
                            <div className="text-xs text-slate-400">{product.category}</div>
                          </TableCell>
                          <TableCell className="text-right">
                            <span className="text-blue-400 font-bold">{product.multiplier}x</span>
                          </TableCell>
                          <TableCell className="text-right text-slate-300">{product.purchaseCount}</TableCell>
                          <TableCell className="text-right text-green-400 font-semibold">
                            ${product.estimatedMonthlyRevenue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                product.growthTrend === 'accelerating'
                                  ? 'default'
                                  : product.growthTrend === 'stable'
                                    ? 'secondary'
                                    : 'outline'
                              }
                            >
                              {product.growthTrend}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {product.badges.map((badge: string) => (
                                <span key={badge} title={badgesData?.[badge]?.description} className="text-lg">
                                  {badgesData?.[badge]?.icon}
                                </span>
                              ))}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </Card>

            {/* Pagination */}
            {leaderboardData && leaderboardData.hasMore && (
              <div className="flex justify-center gap-4 mt-6">
                <Button
                  onClick={() => setPage(Math.max(0, page - 1))}
                  disabled={page === 0}
                  variant="outline"
                  className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600"
                >
                  Previous
                </Button>
                <span className="text-slate-400 py-2">Page {page + 1}</span>
                <Button
                  onClick={() => setPage(page + 1)}
                  disabled={!leaderboardData.hasMore}
                  variant="outline"
                  className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600"
                >
                  Next
                </Button>
              </div>
            )}
          </TabsContent>

          {/* Trending Tab */}
          <TabsContent value="trending">
            <Card className="bg-slate-800 border-slate-700 p-6">
              <h3 className="text-lg font-semibold text-white mb-4">🔥 Trending Products</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {trendingProducts?.map((product: any) => (
                  <Card key={product.productId} className="bg-slate-700 border-slate-600 p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="text-white font-semibold">{product.title}</h4>
                      <span className="text-blue-400 font-bold">{product.multiplier}x</span>
                    </div>
                    <div className="text-sm text-slate-400">
                      <div>Purchases: {product.purchaseCount}</div>
                      <div className="text-green-400 mt-2">Accelerating Growth 📈</div>
                    </div>
                  </Card>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* Badges Info Tab */}
          <TabsContent value="badges">
            <Card className="bg-slate-800 border-slate-700 p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Badge Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {badgesData &&
                  Object.entries(badgesData).map(([key, badge]: [string, any]) => (
                    <Card key={key} className="bg-slate-700 border-slate-600 p-4">
                      <div className="text-3xl mb-2">{badge.icon}</div>
                      <h4 className="text-white font-semibold">{badge.name}</h4>
                      <p className="text-sm text-slate-400 mt-2">{badge.description}</p>
                    </Card>
                  ))}
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
