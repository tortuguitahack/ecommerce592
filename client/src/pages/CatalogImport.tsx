import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

export default function CatalogImport() {
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);

  // Queries
  const statsQuery = trpc.catalogImport.getStatistics.useQuery();
  const integrityQuery = trpc.catalogImport.validateIntegrity.useQuery();

  // Mutations
  const importMutation = trpc.catalogImport.importFromCSV.useMutation({
    onSuccess: () => {
      setIsImporting(false);
      setImportProgress(100);
      statsQuery.refetch();
      integrityQuery.refetch();
    },
    onError: (error) => {
      setIsImporting(false);
      console.error("Import error:", error);
    },
  });

  const syncMutation = trpc.catalogImport.syncWithStripe.useMutation({
    onSuccess: () => {
      statsQuery.refetch();
    },
  });

  const validateMutation = trpc.catalogImport.validateIntegrity.useQuery();

  const handleImport = async () => {
    setIsImporting(true);
    setImportProgress(0);

    // Simulate progress
    const progressInterval = setInterval(() => {
      setImportProgress((prev) => Math.min(prev + Math.random() * 30, 90));
    }, 500);

    try {
      await importMutation.mutateAsync({
        filePath: "/home/ubuntu/upload/stripe_catalog_links.csv",
      });
      clearInterval(progressInterval);
      setImportProgress(100);
    } catch (error) {
      clearInterval(progressInterval);
      console.error("Import failed:", error);
    }
  };

  const stats = statsQuery.data;
  const integrity = integrityQuery.data;

  // Prepare chart data
  const categoryData = stats
    ? Object.entries(stats.byCategory).map(([name, value]) => ({
        name,
        value,
      }))
    : [];

  const priceData = stats
    ? Object.entries(stats.byPrice).map(([name, value]) => ({
        name,
        value,
      }))
    : [];

  const COLORS = [
    "#3b82f6",
    "#ef4444",
    "#10b981",
    "#f59e0b",
    "#8b5cf6",
    "#ec4899",
    "#14b8a6",
    "#f97316",
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Catalog Import & Management</h1>
        <p className="text-gray-500 mt-2">Import 10,000+ products from Stripe catalog</p>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="import">Import</TabsTrigger>
          <TabsTrigger value="validation">Validation</TabsTrigger>
          <TabsTrigger value="sync">Sync</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Products</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats?.total || 0}</div>
                <p className="text-xs text-gray-500">Imported products</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">${stats?.totalRevenue.toFixed(2) || "0.00"}</div>
                <p className="text-xs text-gray-500">Potential revenue</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Valid Products</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{integrity?.valid || 0}</div>
                <p className="text-xs text-gray-500">Data integrity</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Issues Found</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">{integrity?.invalid || 0}</div>
                <p className="text-xs text-gray-500">Needs attention</p>
              </CardContent>
            </Card>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Products by Category</CardTitle>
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
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Products by Price</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={priceData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Import Tab */}
        <TabsContent value="import" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Import Products from CSV</CardTitle>
              <CardDescription>
                Import 10,000 products from stripe_catalog_links.csv
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                  <strong>CSV Location:</strong> /home/ubuntu/upload/stripe_catalog_links.csv
                </p>
                <p className="text-sm text-blue-800 mt-2">
                  <strong>Expected:</strong> 10,000 products with Stripe payment links
                </p>
              </div>

              {isImporting && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Importing products...</p>
                  <Progress value={importProgress} className="w-full" />
                  <p className="text-xs text-gray-500">{Math.round(importProgress)}% complete</p>
                </div>
              )}

              <Button
                onClick={handleImport}
                disabled={isImporting || importMutation.isPending}
                className="w-full"
                size="lg"
              >
                {isImporting ? "Importing..." : "Start Import"}
              </Button>

              {importMutation.data && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-sm font-medium text-green-800">Import completed!</p>
                  <div className="text-sm text-green-700 mt-2 space-y-1">
                    <p>✓ Total: {importMutation.data.total}</p>
                    <p>✓ Imported: {importMutation.data.imported}</p>
                    <p>✓ Updated: {importMutation.data.updated}</p>
                    <p>✓ Failed: {importMutation.data.failed}</p>
                    <p>✓ Duration: {importMutation.data.duration}ms</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Validation Tab */}
        <TabsContent value="validation" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Data Integrity Validation</CardTitle>
              <CardDescription>Validate product data consistency</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                onClick={() => integrityQuery.refetch()}
                disabled={integrityQuery.isFetching}
                variant="outline"
                className="w-full"
              >
                {integrityQuery.isFetching ? "Validating..." : "Run Validation"}
              </Button>

              {integrity && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <p className="text-sm text-gray-600">Valid Products</p>
                      <p className="text-2xl font-bold text-green-600">{integrity.valid}</p>
                    </div>
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <p className="text-sm text-gray-600">Invalid Products</p>
                      <p className="text-2xl font-bold text-red-600">{integrity.invalid}</p>
                    </div>
                  </div>

                  {integrity.issues.length > 0 && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <p className="text-sm font-medium text-yellow-800 mb-2">Issues Found:</p>
                      <ul className="text-sm text-yellow-700 space-y-1">
                        {integrity.issues.slice(0, 10).map((issue, idx) => (
                          <li key={idx}>• {issue}</li>
                        ))}
                        {integrity.issues.length > 10 && (
                          <li>... and {integrity.issues.length - 10} more issues</li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sync Tab */}
        <TabsContent value="sync" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Stripe Synchronization</CardTitle>
              <CardDescription>Sync products with Stripe payment links</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                onClick={() => syncMutation.mutate()}
                disabled={syncMutation.isPending}
                className="w-full"
              >
                {syncMutation.isPending ? "Syncing..." : "Sync with Stripe"}
              </Button>

              {syncMutation.data && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <p className="text-sm text-gray-600">Synced</p>
                      <p className="text-2xl font-bold text-blue-600">{syncMutation.data.synced}</p>
                    </div>
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <p className="text-sm text-gray-600">Failed</p>
                      <p className="text-2xl font-bold text-red-600">{syncMutation.data.failed}</p>
                    </div>
                  </div>

                  {syncMutation.data.errors.length > 0 && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <p className="text-sm font-medium text-red-800 mb-2">Sync Errors:</p>
                      <ul className="text-sm text-red-700 space-y-1">
                        {syncMutation.data.errors.slice(0, 5).map((error, idx) => (
                          <li key={idx}>• {error}</li>
                        ))}
                        {syncMutation.data.errors.length > 5 && (
                          <li>... and {syncMutation.data.errors.length - 5} more errors</li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
