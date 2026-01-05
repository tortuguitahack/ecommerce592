import { useState } from 'react';
import { useAuth } from '@/_core/hooks/useAuth';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CreditCard, QrCode, Link as LinkIcon, Zap, CheckCircle, AlertCircle } from 'lucide-react';
import { useLocation } from 'wouter';

export default function Checkout() {
  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [paymentMethod, setPaymentMethod] = useState<'stripe' | 'qr' | 'link' | 'crypto'>('stripe');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const cartQuery = trpc.ecommerce.getCart.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const createOrderMutation = trpc.ecommerce.createOrder.useMutation();

  if (!isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Checkout</h1>
          <p className="text-gray-600 mb-6">Por favor, inicia sesión para continuar</p>
          <Button onClick={() => navigate('/')} className="bg-blue-600 hover:bg-blue-700">
            Ir a Inicio
          </Button>
        </div>
      </div>
    );
  }

  const handlePayment = async () => {
    if (!cartQuery.data?.items || cartQuery.data.items.length === 0) {
      setErrorMessage('El carrito está vacío');
      return;
    }

    setIsProcessing(true);
    setPaymentStatus('processing');

    try {
      const order = await createOrderMutation.mutateAsync({
        items: cartQuery.data.items.map((item: any) => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.product?.price || '0',
        })),
        total: cartQuery.data.total,
        paymentMethod,
      });

      await new Promise((resolve) => setTimeout(resolve, 2000));

      setPaymentStatus('success');
      setTimeout(() => {
        navigate(`/order/${order.orderId}`);
      }, 2000);
    } catch (error) {
      setPaymentStatus('error');
      setErrorMessage(error instanceof Error ? error.message : 'Error procesando el pago');
      setIsProcessing(false);
    }
  };

  if (cartQuery.isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando carrito...</p>
        </div>
      </div>
    );
  }

  if (!cartQuery.data?.items || cartQuery.data.items.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Carrito Vacío</h1>
          <p className="text-gray-600 mb-6">No hay productos en tu carrito</p>
          <Button onClick={() => navigate('/products')} className="bg-blue-600 hover:bg-blue-700">
            Continuar Comprando
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Checkout</h1>
          <p className="text-gray-600">Completa tu compra de forma segura</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle>Resumen de Orden</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {cartQuery.data.items.map((item: any) => (
                  <div key={item.id} className="flex justify-between items-start border-b pb-4">
                    <div className="flex-1">
                      <p className="font-semibold text-sm">{item.product?.name || 'Producto'}</p>
                      <p className="text-xs text-gray-600">Cantidad: {item.quantity || 1}</p>
                    </div>
                    <p className="font-semibold text-sm">
                      ${(parseFloat(item.product?.price || '0') * (item.quantity || 1)).toFixed(2)}
                    </p>
                  </div>
                ))}

                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal:</span>
                    <span>${cartQuery.data.total}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Impuestos:</span>
                    <span>$0.00</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold border-t pt-2">
                    <span>Total:</span>
                    <span>${cartQuery.data.total}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Método de Pago</CardTitle>
                <CardDescription>Selecciona cómo deseas pagar</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {paymentStatus === 'success' && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <div>
                      <p className="font-semibold text-green-900">¡Pago exitoso!</p>
                      <p className="text-sm text-green-700">Redirigiendo a tu orden...</p>
                    </div>
                  </div>
                )}

                {paymentStatus === 'error' && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 text-red-600" />
                    <div>
                      <p className="font-semibold text-red-900">Error en el pago</p>
                      <p className="text-sm text-red-700">{errorMessage}</p>
                    </div>
                  </div>
                )}

                <Tabs value={paymentMethod} onValueChange={(value) => setPaymentMethod(value as any)}>
                  <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="stripe" className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4" />
                      <span className="hidden sm:inline">Tarjeta</span>
                    </TabsTrigger>
                    <TabsTrigger value="qr" className="flex items-center gap-2">
                      <QrCode className="w-4 h-4" />
                      <span className="hidden sm:inline">QR</span>
                    </TabsTrigger>
                    <TabsTrigger value="link" className="flex items-center gap-2">
                      <LinkIcon className="w-4 h-4" />
                      <span className="hidden sm:inline">Link</span>
                    </TabsTrigger>
                    <TabsTrigger value="crypto" className="flex items-center gap-2">
                      <Zap className="w-4 h-4" />
                      <span className="hidden sm:inline">Crypto</span>
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="stripe" className="space-y-4 mt-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Número de Tarjeta
                      </label>
                      <Input placeholder="4242 4242 4242 4242" className="mb-4" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Vencimiento
                        </label>
                        <Input placeholder="MM/YY" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          CVC
                        </label>
                        <Input placeholder="123" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Nombre en la Tarjeta
                      </label>
                      <Input placeholder="John Doe" />
                    </div>
                  </TabsContent>

                  <TabsContent value="qr" className="space-y-4 mt-6">
                    <div className="bg-gray-100 rounded-lg p-8 flex items-center justify-center">
                      <div className="text-center">
                        <QrCode className="w-32 h-32 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-600">Escanea este código QR con tu billetera</p>
                        <p className="text-sm text-gray-500 mt-2">Monto: ${cartQuery.data.total}</p>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="link" className="space-y-4 mt-6">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <p className="text-sm text-blue-900 mb-4">
                        Se te enviará un link de pago a tu email registrado
                      </p>
                      <Input placeholder="Email" defaultValue={user?.email || ''} />
                    </div>
                  </TabsContent>

                  <TabsContent value="crypto" className="space-y-4 mt-6">
                    <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                      <p className="text-sm text-purple-900 mb-4">
                        Paga con Bitcoin, Ethereum o USDC
                      </p>
                      <div className="space-y-2">
                        <p className="text-xs text-purple-700">Dirección: 1A1z7agoat2GPFH7pPmmCXF...</p>
                        <p className="text-xs text-purple-700">Monto: ${cartQuery.data.total}</p>
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>

                <div className="flex gap-4 pt-6 border-t">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => navigate('/products')}
                    disabled={isProcessing}
                  >
                    Cancelar
                  </Button>
                  <Button
                    className="flex-1 bg-green-600 hover:bg-green-700"
                    onClick={handlePayment}
                    disabled={isProcessing || paymentStatus === 'success'}
                  >
                    {isProcessing ? 'Procesando...' : `Pagar $${cartQuery.data.total}`}
                  </Button>
                </div>

                <p className="text-xs text-gray-500 text-center mt-4">
                  Tu pago es seguro y encriptado. Nunca compartimos tu información.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
