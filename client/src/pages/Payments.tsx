/**
 * PÁGINA DE PAGOS - Stripe Integration
 * Interfaz para procesar pagos y suscripciones
 */

import React, { useState, useEffect } from 'react';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/use-toast';

export default function Payments() {
  const { toast } = useToast();
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'annual'>('monthly');
  const [productAmount, setProductAmount] = useState(29.99);
  const [productName, setProductName] = useState('Premium Product');
  const [loading, setLoading] = useState(false);

  // Obtener configuración de Stripe
  const { data: stripeConfig } = trpc.stripe.getConfig.useQuery();

  // Crear sesión de checkout
  const createCheckoutMutation = trpc.stripe.createCheckoutSession.useMutation({
    onSuccess: (result) => {
      if (result.success && result.url) {
        window.open(result.url, '_blank');
        toast({
          title: 'Redirigiendo a pago',
          description: 'Se abrirá la página de checkout en una nueva pestaña',
        });
      } else {
        toast({
          title: 'Error',
          description: result.error || 'No se pudo crear la sesión de pago',
          variant: 'destructive',
        });
      }
      setLoading(false);
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message || 'Error al procesar el pago',
        variant: 'destructive',
      });
      setLoading(false);
    },
  });

  // Crear sesión de suscripción
  const createSubscriptionMutation = trpc.stripe.createSubscriptionSession.useMutation({
    onSuccess: (result) => {
      if (result.success && result.url) {
        window.open(result.url, '_blank');
        toast({
          title: 'Redirigiendo a suscripción',
          description: 'Se abrirá la página de checkout en una nueva pestaña',
        });
      } else {
        toast({
          title: 'Error',
          description: result.error || 'No se pudo crear la suscripción',
          variant: 'destructive',
        });
      }
      setLoading(false);
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message || 'Error al procesar la suscripción',
        variant: 'destructive',
      });
      setLoading(false);
    },
  });

  // Obtener historial de pagos
  const { data: paymentHistory } = trpc.stripe.getPaymentHistory.useQuery();

  // Manejar pago de producto
  const handleProductPayment = async () => {
    if (!productName || productAmount <= 0) {
      toast({
        title: 'Error',
        description: 'Por favor completa todos los campos',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    const origin = window.location.origin;

    createCheckoutMutation.mutate({
      productId: `prod_${Date.now()}`,
      productName,
      amount: productAmount,
      quantity: 1,
      successUrl: `${origin}/payments?success=true`,
      cancelUrl: `${origin}/payments?canceled=true`,
    });
  };

  // Manejar suscripción
  const handleSubscription = async (plan: 'monthly' | 'annual') => {
    setLoading(true);
    const origin = window.location.origin;
    const amount = plan === 'monthly' ? 9.99 : 99.99;
    const interval = plan === 'monthly' ? 'month' : 'year';

    createSubscriptionMutation.mutate({
      priceId: `price_${plan}_${Date.now()}`,
      planName: `Plan ${plan === 'monthly' ? 'Mensual' : 'Anual'}`,
      amount,
      interval,
      successUrl: `${origin}/payments?subscription=success`,
      cancelUrl: `${origin}/payments?subscription=canceled`,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Centro de Pagos</h1>
          <p className="text-slate-400">
            Gestiona tus pagos y suscripciones de forma segura con Stripe
          </p>
          {stripeConfig?.testMode && (
            <div className="mt-4 p-3 bg-yellow-900/30 border border-yellow-700 rounded-lg">
              <p className="text-yellow-300 text-sm">
                ⚠️ Modo de prueba activo. Usa la tarjeta 4242 4242 4242 4242 para pruebas.
              </p>
            </div>
          )}
        </div>

        <Tabs defaultValue="products" className="space-y-6">
          <TabsList className="bg-slate-800 border border-slate-700">
            <TabsTrigger value="products" className="text-slate-300">
              Productos
            </TabsTrigger>
            <TabsTrigger value="subscriptions" className="text-slate-300">
              Suscripciones
            </TabsTrigger>
            <TabsTrigger value="history" className="text-slate-300">
              Historial
            </TabsTrigger>
          </TabsList>

          {/* Productos */}
          <TabsContent value="products" className="space-y-6">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Comprar Producto</CardTitle>
                <CardDescription className="text-slate-400">
                  Realiza una compra única de un producto
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Nombre del Producto
                  </label>
                  <Input
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    placeholder="Ej: Premium Product"
                    className="bg-slate-700 border-slate-600 text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Precio (USD)
                  </label>
                  <Input
                    type="number"
                    value={productAmount}
                    onChange={(e) => setProductAmount(parseFloat(e.target.value))}
                    placeholder="0.00"
                    step="0.01"
                    className="bg-slate-700 border-slate-600 text-white"
                  />
                </div>

                <div className="pt-4">
                  <Button
                    onClick={handleProductPayment}
                    disabled={loading}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    {loading ? 'Procesando...' : `Pagar $${productAmount.toFixed(2)}`}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Productos Predefinidos */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { name: 'Starter', price: 19.99 },
                { name: 'Professional', price: 49.99 },
                { name: 'Enterprise', price: 99.99 },
              ].map((product) => (
                <Card key={product.name} className="bg-slate-800 border-slate-700">
                  <CardHeader>
                    <CardTitle className="text-white">{product.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="text-3xl font-bold text-blue-400">
                      ${product.price.toFixed(2)}
                    </div>
                    <Button
                      onClick={() => {
                        setProductName(product.name);
                        setProductAmount(product.price);
                        handleProductPayment();
                      }}
                      disabled={loading}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      Comprar
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Suscripciones */}
          <TabsContent value="subscriptions" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Plan Mensual */}
              <Card className="bg-slate-800 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-white">Plan Mensual</CardTitle>
                  <CardDescription className="text-slate-400">
                    Renovación automática cada mes
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-4xl font-bold text-blue-400">$9.99</div>
                  <p className="text-slate-400 text-sm">por mes</p>
                  <ul className="space-y-2 text-slate-300 text-sm">
                    <li>✓ Acceso completo</li>
                    <li>✓ Soporte prioritario</li>
                    <li>✓ Actualizaciones gratis</li>
                    <li>✓ Cancelar en cualquier momento</li>
                  </ul>
                  <Button
                    onClick={() => handleSubscription('monthly')}
                    disabled={loading}
                    className="w-full bg-green-600 hover:bg-green-700 text-white"
                  >
                    {loading ? 'Procesando...' : 'Suscribirse'}
                  </Button>
                </CardContent>
              </Card>

              {/* Plan Anual */}
              <Card className="bg-slate-800 border-slate-700 border-green-500">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-white">Plan Anual</CardTitle>
                      <CardDescription className="text-slate-400">
                        Renovación automática cada año
                      </CardDescription>
                    </div>
                    <span className="bg-green-600 text-white px-3 py-1 rounded-full text-xs font-bold">
                      AHORRA 17%
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-4xl font-bold text-blue-400">$99.99</div>
                  <p className="text-slate-400 text-sm">por año</p>
                  <ul className="space-y-2 text-slate-300 text-sm">
                    <li>✓ Todo lo del plan mensual</li>
                    <li>✓ Descuento especial</li>
                    <li>✓ Facturación anual</li>
                    <li>✓ Cancelar en cualquier momento</li>
                  </ul>
                  <Button
                    onClick={() => handleSubscription('annual')}
                    disabled={loading}
                    className="w-full bg-green-600 hover:bg-green-700 text-white"
                  >
                    {loading ? 'Procesando...' : 'Suscribirse'}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Historial */}
          <TabsContent value="history" className="space-y-6">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Historial de Pagos</CardTitle>
                <CardDescription className="text-slate-400">
                  Tus transacciones recientes
                </CardDescription>
              </CardHeader>
              <CardContent>
                {paymentHistory && paymentHistory.payments.length > 0 ? (
                  <div className="space-y-4">
                    {paymentHistory.payments.map((payment) => (
                      <div
                        key={payment.id}
                        className="flex items-center justify-between p-4 bg-slate-700 rounded-lg border border-slate-600"
                      >
                        <div>
                          <p className="text-white font-medium">{payment.description}</p>
                          <p className="text-slate-400 text-sm">
                            {new Date(payment.date).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-white font-bold">
                            ${payment.amount.toFixed(2)} {payment.currency.toUpperCase()}
                          </p>
                          <p
                            className={`text-sm ${
                              payment.status === 'succeeded'
                                ? 'text-green-400'
                                : 'text-yellow-400'
                            }`}
                          >
                            {payment.status === 'succeeded' ? 'Completado' : 'Pendiente'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-slate-400">No hay pagos registrados</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
