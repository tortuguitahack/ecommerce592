import { StripeCheckoutButtons } from '@/components/StripeCheckoutButtons';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function StripePayments() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-12 text-center">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Apollo IA Workflow Premium
          </h1>
          <p className="text-xl text-gray-600 mb-2">
            Gana pasivo con inteligencia artificial
          </p>
          <p className="text-gray-500">
            Acceso inmediato a herramientas de automatización de última generación
          </p>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
          {/* Left Column - Features */}
          <div className="lg:col-span-1 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">¿Qué incluye?</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-3">
                  <span className="text-2xl">🤖</span>
                  <div>
                    <p className="font-semibold">Agentes IA Automáticos</p>
                    <p className="text-sm text-gray-600">Trabajan 24/7 sin intervención</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <span className="text-2xl">📊</span>
                  <div>
                    <p className="font-semibold">Dashboard en Tiempo Real</p>
                    <p className="text-sm text-gray-600">Monitorea tus ganancias al instante</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <span className="text-2xl">💰</span>
                  <div>
                    <p className="font-semibold">Múltiples Fuentes de Ingresos</p>
                    <p className="text-sm text-gray-600">Amazon, Gumroad, NFT, y más</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <span className="text-2xl">🔗</span>
                  <div>
                    <p className="font-semibold">Integraciones Avanzadas</p>
                    <p className="text-sm text-gray-600">n8n, Stripe, APIs reales</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <span className="text-2xl">📈</span>
                  <div>
                    <p className="font-semibold">Escalabilidad Ilimitada</p>
                    <p className="text-sm text-gray-600">Crece sin límites técnicos</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-blue-50 border-blue-200">
              <CardHeader>
                <CardTitle className="text-lg text-blue-900">Garantía</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-blue-800">
                <p>
                  Si no estás satisfecho en los primeros 30 días, te devolvemos el 100% de tu dinero.
                  Sin preguntas, sin complicaciones.
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Payment Options */}
          <div className="lg:col-span-2">
            <StripeCheckoutButtons />
          </div>
        </div>

        {/* FAQ Section */}
        <Card>
          <CardHeader>
            <CardTitle>Preguntas Frecuentes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                ¿Cuándo recibo acceso?
              </h3>
              <p className="text-gray-600">
                Inmediatamente después de completar el pago. Recibirás un email con tu enlace de descarga y credenciales de acceso.
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                ¿Puedo cambiar de plan después?
              </h3>
              <p className="text-gray-600">
                Sí, puedes actualizar a un plan superior en cualquier momento. Solo pagarás la diferencia.
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                ¿Hay soporte técnico?
              </h3>
              <p className="text-gray-600">
                Sí, incluye soporte por email y acceso a nuestra comunidad privada con otros usuarios.
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                ¿Necesito conocimientos técnicos?
              </h3>
              <p className="text-gray-600">
                No, todo está preconfigurado. Solo necesitas seguir las instrucciones y los agentes IA harán el trabajo.
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                ¿Qué métodos de pago aceptan?
              </h3>
              <p className="text-gray-600">
                Aceptamos todas las tarjetas de crédito/débito (Visa, Mastercard, Amex), transferencias bancarias, códigos QR y criptomonedas.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="mt-12 text-center text-gray-600">
          <p>© 2025 Apollo Peak. Todos los derechos reservados.</p>
          <p className="text-sm mt-2">
            Pagos seguros procesados por Stripe | Privacidad garantizada
          </p>
        </div>
      </div>
    </div>
  );
}
