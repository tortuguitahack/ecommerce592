import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ExternalLink, Loader2 } from 'lucide-react';

export function StripeCheckoutButtons() {
  const [selectedLink, setSelectedLink] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const linksQuery = trpc.stripeCheckout.getAllLinks.useQuery();
  const summaryQuery = trpc.stripeCheckout.getSummary.useQuery();

  const handleCheckout = (url: string) => {
    setIsLoading(true);
    window.open(url, '_blank');
    setTimeout(() => setIsLoading(false), 500);
  };

  if (linksQuery.isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  const links = linksQuery.data || [];
  const summary = summaryQuery.data;

  return (
    <div className="space-y-6">
      {/* Resumen de Estadísticas */}
      {summary && (
        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50">
          <CardHeader>
            <CardTitle className="text-lg">Resumen de Pagos</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-gray-600">Total Pagos</p>
              <p className="text-2xl font-bold text-blue-600">{summary.stats.total}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Completados</p>
              <p className="text-2xl font-bold text-green-600">{summary.stats.completed}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Tasa Conversión</p>
              <p className="text-2xl font-bold text-purple-600">{summary.stats.conversionRate}%</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Ingresos Totales</p>
              <p className="text-2xl font-bold text-green-700">${summary.stats.totalRevenue}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Links de Pago */}
      <div className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Opciones de Pago</h2>
          <p className="text-gray-600">Selecciona un producto para proceder al pago seguro con Stripe</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {links.map((link) => (
            <Card
              key={link.id}
              className={`cursor-pointer transition-all hover:shadow-lg ${
                selectedLink === link.id ? 'ring-2 ring-blue-500' : ''
              }`}
              onClick={() => setSelectedLink(link.id)}
            >
              <CardHeader>
                <CardTitle className="text-lg">{link.name}</CardTitle>
                <CardDescription>{link.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-bold text-blue-600">${link.price}</span>
                  <span className="text-sm text-gray-600">USD</span>
                </div>

                <Button
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  onClick={() => handleCheckout(link.url)}
                  disabled={isLoading}
                >
                  {isLoading && selectedLink === link.id ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Abriendo...
                    </>
                  ) : (
                    <>
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Ir a Pagar
                    </>
                  )}
                </Button>

                <p className="text-xs text-gray-500 text-center">
                  Serás redirigido a Stripe para completar el pago de forma segura
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Información de Seguridad */}
      <Card className="bg-green-50 border-green-200">
        <CardHeader>
          <CardTitle className="text-green-900">Seguridad Garantizada</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-green-800">
          <ul className="space-y-2">
            <li>✓ Pagos procesados por Stripe, líder en seguridad de pagos</li>
            <li>✓ Encriptación SSL de 256 bits para todas las transacciones</li>
            <li>✓ Cumplimiento con estándares PCI-DSS</li>
            <li>✓ Protección contra fraude con tecnología avanzada</li>
            <li>✓ Soporte 24/7 para cualquier problema de pago</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
