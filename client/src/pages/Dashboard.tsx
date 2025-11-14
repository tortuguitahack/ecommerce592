import { useEffect, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import StatsCards from "@/components/StatsCards";
import RevenueChart from "@/components/RevenueChart";
import WorkflowStatus from "@/components/WorkflowStatus";
import TransactionsTable from "@/components/TransactionsTable";
import AffiliateMetrics from "@/components/AffiliateMetrics";
import APIUsageMetrics from "@/components/APIUsageMetrics";
import MembershipMetrics from "@/components/MembershipMetrics";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { RefreshCw, Download } from "lucide-react";

export default function Dashboard() {
  const { user, isAuthenticated } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  // Mock data - en producción, esto vendría de tRPC queries
  const [chartData] = useState([
    { time: "00:00", earnings: 45.2, executions: 3 },
    { time: "04:00", earnings: 120.5, executions: 8 },
    { time: "08:00", earnings: 230.8, executions: 15 },
    { time: "12:00", earnings: 185.3, executions: 12 },
    { time: "16:00", earnings: 310.2, executions: 20 },
    { time: "20:00", earnings: 425.7, executions: 28 },
    { time: "23:59", earnings: 550.0, executions: 35 },
  ]);

  const [workflowEarnings] = useState([
    { name: "Amazon Influencer", value: 125.5 },
    { name: "Stock AI", value: 89.3 },
    { name: "Notion Templates", value: 210.5 },
    { name: "Redbubble", value: 95.2 },
    { name: "NFT Sales", value: 450.0 },
    { name: "Audio Loops", value: 65.8 },
    { name: "Newsletter", value: 180.0 },
    { name: "DeFi Yield", value: 334.6 },
  ]);

  const [workflows] = useState([
    {
      id: 1,
      name: "Amazon Influencer Shorts",
      type: "Video Content",
      status: "running" as const,
      earnings: 125.5,
      executionCount: 28,
      errorCount: 1,
      lastRun: new Date(Date.now() - 2 * 60 * 60 * 1000),
      nextRun: new Date(Date.now() + 2 * 60 * 60 * 1000),
    },
    {
      id: 2,
      name: "Stock AI Photos",
      type: "Image Generation",
      status: "completed" as const,
      earnings: 89.3,
      executionCount: 24,
      errorCount: 0,
      lastRun: new Date(Date.now() - 6 * 60 * 60 * 1000),
      nextRun: new Date(Date.now() + 6 * 60 * 60 * 1000),
    },
    {
      id: 3,
      name: "Notion Templates",
      type: "Product Creation",
      status: "idle" as const,
      earnings: 210.5,
      executionCount: 15,
      errorCount: 0,
      lastRun: new Date(Date.now() - 12 * 60 * 60 * 1000),
      nextRun: new Date(Date.now() + 12 * 60 * 60 * 1000),
    },
    {
      id: 4,
      name: "Redbubble Bulk Design",
      type: "Print-on-Demand",
      status: "completed" as const,
      earnings: 95.2,
      executionCount: 20,
      errorCount: 2,
      lastRun: new Date(Date.now() - 8 * 60 * 60 * 1000),
      nextRun: new Date(Date.now() + 8 * 60 * 60 * 1000),
    },
  ]);

  const [transactions] = useState([
    {
      id: 1,
      workflowId: 1,
      amount: 45.5,
      currency: "USD",
      status: "completed" as const,
      description: "Amazon Influencer Commission",
      createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
    },
    {
      id: 2,
      productId: "notion-budget",
      amount: 9.99,
      currency: "USD",
      status: "completed" as const,
      description: "Notion Template Sale",
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    },
    {
      id: 3,
      workflowId: 2,
      amount: 0.45,
      currency: "USD",
      status: "pending" as const,
      description: "Stock Photo Royalty",
      createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
    },
    {
      id: 4,
      workflowId: 4,
      amount: 2.3,
      currency: "USD",
      status: "completed" as const,
      description: "Redbubble T-shirt Sale",
      createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
    },
  ]);

  const [affiliateData] = useState([
    { date: "Mon", clicks: 245, conversions: 12, earnings: 185.5 },
    { date: "Tue", clicks: 312, conversions: 18, earnings: 245.3 },
    { date: "Wed", clicks: 289, conversions: 15, earnings: 210.8 },
    { date: "Thu", clicks: 401, conversions: 22, earnings: 325.2 },
    { date: "Fri", clicks: 378, conversions: 20, earnings: 298.5 },
    { date: "Sat", clicks: 456, conversions: 28, earnings: 412.3 },
    { date: "Sun", clicks: 389, conversions: 24, earnings: 356.8 },
  ]);

  const [apiData] = useState([
    { date: "Mon", requests: 1245, revenue: 185.5 },
    { date: "Tue", requests: 1512, revenue: 245.3 },
    { date: "Wed", requests: 1389, revenue: 210.8 },
    { date: "Thu", requests: 1601, revenue: 325.2 },
    { date: "Fri", requests: 1778, revenue: 298.5 },
    { date: "Sat", requests: 1956, revenue: 412.3 },
    { date: "Sun", requests: 1889, revenue: 356.8 },
  ]);

  const [membershipData] = useState([
    { date: "Week 1", activeMembers: 145, newMembers: 12, churnRate: 2.1, revenue: 1450 },
    { date: "Week 2", activeMembers: 158, newMembers: 15, churnRate: 1.9, revenue: 1580 },
    { date: "Week 3", activeMembers: 172, newMembers: 18, churnRate: 1.7, revenue: 1720 },
    { date: "Week 4", activeMembers: 189, newMembers: 22, churnRate: 1.5, revenue: 1890 },
  ]);

  const [endpointUsage] = useState([
    { name: "Image Generation", calls: 1245, revenue: 325.5 },
    { name: "Video Processing", calls: 856, revenue: 285.3 },
    { name: "Text Analysis", calls: 2145, revenue: 215.8 },
    { name: "Data Export", calls: 634, revenue: 125.2 },
    { name: "Custom Integration", calls: 412, revenue: 198.5 },
  ]);

  const handleRefresh = async () => {
    setRefreshing(true);
    // Simular refresh
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setRefreshing(false);
  };

  const handleExport = () => {
    // Exportar datos a CSV
    console.log("Exporting data...");
  };

  if (!isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Dashboard de Monitoreo
          </h1>
          <p className="text-gray-600 mb-6">Por favor, inicia sesión para continuar</p>
        </div>
      </div>
    );
  }

  const totalEarnings = chartData.reduce((sum, d) => sum + d.earnings, 0);
  const totalWorkflows = workflows.length;
  const activeExecutions = chartData[chartData.length - 1].executions;
  const successRate =
    (workflows.reduce((sum, w) => sum + w.executionCount - w.errorCount, 0) /
      workflows.reduce((sum, w) => sum + w.executionCount, 0)) *
    100;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Ecosistema de Automatización
            </h1>
            <p className="text-gray-600 mt-1">
              Bienvenido, {user?.name || "Usuario"}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExport}
            >
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <StatsCards
          totalEarnings={totalEarnings}
          totalWorkflows={totalWorkflows}
          activeExecutions={activeExecutions}
          successRate={successRate}
        />

        {/* Tabs */}
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-5 mb-6">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="affiliate">Affiliate</TabsTrigger>
            <TabsTrigger value="api">API</TabsTrigger>
            <TabsTrigger value="membership">Membership</TabsTrigger>
            <TabsTrigger value="transactions">Transactions</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <RevenueChart data={chartData} workflowEarnings={workflowEarnings} />
            <WorkflowStatus workflows={workflows} />
          </TabsContent>

          {/* Affiliate Tab */}
          <TabsContent value="affiliate">
            <AffiliateMetrics
              data={affiliateData}
              totalEarnings={2034.4}
              totalClicks={2670}
              totalConversions={139}
              conversionRate={5.2}
            />
          </TabsContent>

          {/* API Tab */}
          <TabsContent value="api">
            <APIUsageMetrics
              data={apiData}
              endpointUsage={endpointUsage}
              totalRequests={10370}
              totalRevenue={2034.4}
              avgResponseTime={245}
              errorRate={0.8}
            />
          </TabsContent>

          {/* Membership Tab */}
          <TabsContent value="membership">
            <MembershipMetrics
              data={membershipData}
              totalMembers={189}
              activeMembers={189}
              monthlyRecurringRevenue={7640}
              churnRate={1.5}
            />
          </TabsContent>

          {/* Transactions Tab */}
          <TabsContent value="transactions">
            <TransactionsTable transactions={transactions} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
