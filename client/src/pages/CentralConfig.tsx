import { useState } from 'react';
import { useAuth } from '@/_core/hooks/useAuth';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertCircle, CheckCircle2, Loader2, RefreshCw, Settings } from 'lucide-react';

export default function CentralConfig() {
  const { user, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('connections');
  const [loading, setLoading] = useState(false);

  // Queries
  const connectionsQuery = trpc.n8nOllama.validateConnections.useQuery(undefined, {
    refetchInterval: 30000,
  });

  const systemStatusQuery = trpc.n8nOllama.getSystemStatus.useQuery(undefined, {
    refetchInterval: 30000,
  });

  const workflowsQuery = trpc.n8nOllama.getWorkflows.useQuery(undefined, {
    refetchInterval: 60000,
  });

  const ollamaModelsQuery = trpc.n8nOllama.getOllamaModels.useQuery(undefined, {
    refetchInterval: 60000,
  });

  const handleRefresh = async () => {
    setLoading(true);
    await Promise.all([
      connectionsQuery.refetch(),
      systemStatusQuery.refetch(),
      workflowsQuery.refetch(),
      ollamaModelsQuery.refetch(),
    ]);
    setLoading(false);
  };

  if (!isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Configuración Central</h1>
          <p className="text-gray-600">Por favor, inicia sesión para continuar</p>
        </div>
      </div>
    );
  }

  const connections = connectionsQuery.data || { n8n: false, ollama: false, mode: 'simulated' };
  const systemStatus = systemStatusQuery.data || {};

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
              <Settings className="w-8 h-8 text-blue-600" />
              Configuración Central
            </h1>
            <p className="text-gray-600 mt-1">Gestiona todas tus integraciones en un solo lugar</p>
          </div>
          <Button
            onClick={handleRefresh}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
        </div>

        {/* Connection Status */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Estado de n8n</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                {connections.n8n ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                    <span className="text-green-700 font-semibold">Conectado</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-5 h-5 text-yellow-500" />
                    <span className="text-yellow-700 font-semibold">Simulado</span>
                  </>
                )}
              </div>
              <p className="text-xs text-gray-600 mt-2">
                {connections.n8n ? 'Conectado a n8n real' : 'Usando modo simulado'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Estado de Ollama</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                {connections.ollama ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                    <span className="text-green-700 font-semibold">Conectado</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-5 h-5 text-yellow-500" />
                    <span className="text-yellow-700 font-semibold">Simulado</span>
                  </>
                )}
              </div>
              <p className="text-xs text-gray-600 mt-2">
                {connections.ollama ? 'Conectado a Ollama real' : 'Usando modo simulado'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Modo de Operación</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                {connections.mode === 'real' ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                    <span className="text-green-700 font-semibold">Producción</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-5 h-5 text-blue-500" />
                    <span className="text-blue-700 font-semibold">Desarrollo</span>
                  </>
                )}
              </div>
              <p className="text-xs text-gray-600 mt-2">
                {connections.mode === 'real' ? 'Conectado a servicios reales' : 'Usando datos simulados'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="connections">Conexiones</TabsTrigger>
            <TabsTrigger value="workflows">Workflows</TabsTrigger>
            <TabsTrigger value="ollama">Ollama</TabsTrigger>
            <TabsTrigger value="payments">Pagos</TabsTrigger>
          </TabsList>

          {/* Connections Tab */}
          <TabsContent value="connections" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Estado de Conexiones</CardTitle>
                <CardDescription>
                  Verifica el estado de todas tus integraciones
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-4 bg-gray-100 rounded-lg">
                    <div>
                      <h4 className="font-semibold text-gray-900">n8n</h4>
                      <p className="text-sm text-gray-600">
                        {connections.n8n
                          ? 'Conectado a http://localhost:5678'
                          : 'Modo simulado - Conectar a n8n real'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {connections.n8n ? (
                        <CheckCircle2 className="w-6 h-6 text-green-500" />
                      ) : (
                        <AlertCircle className="w-6 h-6 text-yellow-500" />
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-100 rounded-lg">
                    <div>
                      <h4 className="font-semibold text-gray-900">Ollama</h4>
                      <p className="text-sm text-gray-600">
                        {connections.ollama
                          ? 'Conectado a http://localhost:8080'
                          : 'Modo simulado - Conectar a Ollama real'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {connections.ollama ? (
                        <CheckCircle2 className="w-6 h-6 text-green-500" />
                      ) : (
                        <AlertCircle className="w-6 h-6 text-yellow-500" />
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-100 rounded-lg">
                    <div>
                      <h4 className="font-semibold text-gray-900">Stripe</h4>
                      <p className="text-sm text-gray-600">Sistema de pagos integrado</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-6 h-6 text-green-500" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Workflows Tab */}
          <TabsContent value="workflows" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Workflows</CardTitle>
                <CardDescription>
                  {workflowsQuery.isLoading ? (
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Cargando workflows...
                    </div>
                  ) : (
                    `Total: ${workflowsQuery.data?.count || 0} workflows`
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {workflowsQuery.isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                  </div>
                ) : workflowsQuery.data?.workflows && workflowsQuery.data.workflows.length > 0 ? (
                  <div className="space-y-3">
                    {workflowsQuery.data.workflows.map((wf: any) => (
                      <div key={wf.id} className="flex items-center justify-between p-4 bg-gray-100 rounded-lg">
                        <div>
                          <h4 className="font-semibold text-gray-900">{wf.name}</h4>
                          <p className="text-sm text-gray-600">
                            {wf.active ? '✓ Activo' : '○ Inactivo'} • {wf.nodes || 0} nodos
                          </p>
                        </div>
                        <Button variant="outline" size="sm">
                          Ver Detalles
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600 text-center py-8">No hay workflows disponibles</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Ollama Tab */}
          <TabsContent value="ollama" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Modelos de Ollama</CardTitle>
                <CardDescription>
                  {ollamaModelsQuery.isLoading ? (
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Cargando modelos...
                    </div>
                  ) : (
                    `Total: ${ollamaModelsQuery.data?.count || 0} modelos disponibles`
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {ollamaModelsQuery.isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                  </div>
                ) : ollamaModelsQuery.data?.models && ollamaModelsQuery.data.models.length > 0 ? (
                  <div className="space-y-3">
                    {ollamaModelsQuery.data.models.map((model: any) => (
                      <div key={model.name} className="flex items-center justify-between p-4 bg-gray-100 rounded-lg">
                        <div>
                          <h4 className="font-semibold text-gray-900">{model.name}</h4>
                          <p className="text-sm text-gray-600">
                            {model.size ? `${(model.size / 1024 / 1024 / 1024).toFixed(2)} GB` : 'Tamaño desconocido'}
                          </p>
                        </div>
                        <Button variant="outline" size="sm">
                          Usar
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600 text-center py-8">No hay modelos disponibles</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Sistema de Pagos</CardTitle>
                <CardDescription>
                  Gestiona tus pasarelas de pago y configuración
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-4 bg-gray-100 rounded-lg">
                    <div>
                      <h4 className="font-semibold text-gray-900">Stripe</h4>
                      <p className="text-sm text-gray-600">Tarjetas de crédito y débito</p>
                    </div>
                    <Button className="bg-green-600 hover:bg-green-700" size="sm">
                      Configurar
                    </Button>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-100 rounded-lg">
                    <div>
                      <h4 className="font-semibold text-gray-900">Códigos QR</h4>
                      <p className="text-sm text-gray-600">Pagos con código QR dinámico</p>
                    </div>
                    <Button className="bg-blue-600 hover:bg-blue-700" size="sm">
                      Generar
                    </Button>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-100 rounded-lg">
                    <div>
                      <h4 className="font-semibold text-gray-900">Links de Pago</h4>
                      <p className="text-sm text-gray-600">Links personalizados para pagos</p>
                    </div>
                    <Button className="bg-purple-600 hover:bg-purple-700" size="sm">
                      Crear
                    </Button>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-100 rounded-lg">
                    <div>
                      <h4 className="font-semibold text-gray-900">Criptomonedas</h4>
                      <p className="text-sm text-gray-600">USDC/USDT en BNB Chain</p>
                    </div>
                    <Button className="bg-orange-600 hover:bg-orange-700" size="sm">
                      Configurar
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* System Status */}
        {systemStatus && (
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Estado del Sistema</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {systemStatus.stats && (
                  <>
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <p className="text-sm text-gray-600">Total de Workflows</p>
                      <p className="text-2xl font-bold text-blue-600">
                        {systemStatus.stats.totalWorkflows}
                      </p>
                    </div>
                    <div className="p-4 bg-green-50 rounded-lg">
                      <p className="text-sm text-gray-600">Workflows Activos</p>
                      <p className="text-2xl font-bold text-green-600">
                        {systemStatus.stats.activeWorkflows}
                      </p>
                    </div>
                    <div className="p-4 bg-purple-50 rounded-lg">
                      <p className="text-sm text-gray-600">Total de Ejecuciones</p>
                      <p className="text-2xl font-bold text-purple-600">
                        {systemStatus.stats.totalExecutions}
                      </p>
                    </div>
                    <div className="p-4 bg-orange-50 rounded-lg">
                      <p className="text-sm text-gray-600">Tasa de Éxito</p>
                      <p className="text-2xl font-bold text-orange-600">
                        {systemStatus.stats.successRate}%
                      </p>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
