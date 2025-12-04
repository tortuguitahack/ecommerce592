/**
 * STRIPE PAYMENT PROCESSOR
 * Procesamiento de pagos y gestión de transacciones
 */

interface PaymentRequest {
  workflowId: string;
  executionId: string;
  amount: number;
  currency: string;
  metadata: Record<string, any>;
}

interface PaymentResult {
  success: boolean;
  paymentId: string;
  amount: number;
  status: 'succeeded' | 'failed' | 'pending';
  error?: string;
  timestamp: Date;
}

export class StripePaymentProcessor {
  private stripeApiKey = process.env.STRIPE_API_KEY || '';
  private stripeApiUrl = 'https://api.stripe.com/v1';
  private bankAccount = {
    routingNumber: '101019644',
    accountNumber: '211534854868',
    accountHolder: 'Diego Edgardo Cortez Yañez',
    bankName: 'Lead Bank',
  };

  /**
   * Procesar pago de workflow completado
   */
  async processWorkflowPayment(request: PaymentRequest): Promise<PaymentResult> {
    const result: PaymentResult = {
      success: false,
      paymentId: '',
      amount: request.amount,
      status: 'pending',
      timestamp: new Date(),
    };

    try {
      console.log(`💳 Procesando pago: $${request.amount} para workflow ${request.workflowId}`);

      // 1. Crear Payment Intent
      const paymentIntent = await this.createPaymentIntent(request);

      if (!paymentIntent) {
        result.error = 'No se pudo crear Payment Intent';
        return result;
      }

      result.paymentId = paymentIntent.id;

      // 2. Confirmar pago con cuenta bancaria
      const confirmed = await this.confirmPayment(paymentIntent.id);

      if (!confirmed) {
        result.error = 'No se pudo confirmar el pago';
        return result;
      }

      result.success = true;
      result.status = 'succeeded';

      console.log(`✅ Pago procesado: ${paymentIntent.id}`);
    } catch (error) {
      result.success = false;
      result.status = 'failed';
      result.error = error instanceof Error ? error.message : 'Error desconocido';
      console.error('❌ Error procesando pago:', error);
    }

    return result;
  }

  /**
   * Crear Payment Intent en Stripe
   */
  private async createPaymentIntent(request: PaymentRequest): Promise<any> {
    try {
      const formData = new URLSearchParams();
      formData.append('amount', Math.round(request.amount * 100).toString()); // En centavos
      formData.append('currency', request.currency);
      formData.append('payment_method_types[]', 'us_bank_account');
      formData.append('metadata[workflowId]', request.workflowId);
      formData.append('metadata[executionId]', request.executionId);

      const response = await fetch(`${this.stripeApiUrl}/payment_intents`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.stripeApiKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
      });

      if (!response.ok) {
        throw new Error(`Stripe API error: ${response.statusText}`);
      }

      const paymentIntent = await response.json();
      console.log(`📝 Payment Intent creado: ${paymentIntent.id}`);

      return paymentIntent;
    } catch (error) {
      console.error('❌ Error creando Payment Intent:', error);
      return null;
    }
  }

  /**
   * Confirmar pago
   */
  private async confirmPayment(paymentIntentId: string): Promise<any> {
    try {
      const formData = new URLSearchParams();
      formData.append('payment_method', 'pm_usBankAccount');
      formData.append('mandate_data[customer_acceptance][type]', 'online');
      formData.append('mandate_data[customer_acceptance][accepted_at]', new Date().toISOString());

      const response = await fetch(
        `${this.stripeApiUrl}/payment_intents/${paymentIntentId}/confirm`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.stripeApiKey}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: formData.toString(),
        }
      );

      if (!response.ok) {
        throw new Error(`Stripe API error: ${response.statusText}`);
      }

      const confirmed = await response.json();
      console.log(`✅ Pago confirmado: ${confirmed.status}`);

      return confirmed;
    } catch (error) {
      console.error('❌ Error confirmando pago:', error);
      return null;
    }
  }

  /**
   * Obtener estado de pago
   */
  async getPaymentStatus(paymentIntentId: string): Promise<any> {
    try {
      const response = await fetch(
        `${this.stripeApiUrl}/payment_intents/${paymentIntentId}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${this.stripeApiKey}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Stripe API error: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('❌ Error obteniendo estado de pago:', error);
      return null;
    }
  }

  /**
   * Obtener balance de cuenta
   */
  async getAccountBalance(): Promise<any> {
    try {
      const response = await fetch(`${this.stripeApiUrl}/balance`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.stripeApiKey}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Stripe API error: ${response.statusText}`);
      }

      const balance = await response.json();
      console.log(`💰 Balance de cuenta: $${(balance.available[0].amount / 100).toFixed(2)}`);

      return balance;
    } catch (error) {
      console.error('❌ Error obteniendo balance:', error);
      return null;
    }
  }

  /**
   * Listar transacciones recientes
   */
  async listTransactions(limit: number = 10): Promise<any> {
    try {
      const response = await fetch(
        `${this.stripeApiUrl}/balance_transactions?limit=${limit}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${this.stripeApiKey}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Stripe API error: ${response.statusText}`);
      }

      const transactions = await response.json();
      console.log(`📋 ${transactions.data.length} transacciones recientes`);

      return transactions.data;
    } catch (error) {
      console.error('❌ Error listando transacciones:', error);
      return [];
    }
  }

  /**
   * Calcular monto de pago basado en métricas
   */
  calculatePaymentAmount(metrics: {
    conversions?: number;
    clicks?: number;
    sales?: number;
    successRate?: number;
  }): number {
    let amount = 0;

    // Conversiones: $2.50 por conversión
    if (metrics.conversions) {
      amount += metrics.conversions * 2.5;
    }

    // Clicks: $0.10 por click
    if (metrics.clicks) {
      amount += metrics.clicks * 0.1;
    }

    // Ventas: $5.00 por venta
    if (metrics.sales) {
      amount += metrics.sales * 5.0;
    }

    // Multiplicador por tasa de éxito
    if (metrics.successRate) {
      amount *= metrics.successRate / 100;
    }

    return Math.max(amount, 0); // Mínimo $0
  }

  /**
   * Obtener información de cuenta bancaria
   */
  getBankAccountInfo() {
    return {
      ...this.bankAccount,
      lastFourDigits: this.bankAccount.accountNumber.slice(-4),
    };
  }

  /**
   * Validar monto mínimo para pago
   */
  isValidPaymentAmount(amount: number): boolean {
    const minimumAmount = 1.0; // Mínimo $1.00
    const maximumAmount = 10000.0; // Máximo $10,000.00

    return amount >= minimumAmount && amount <= maximumAmount;
  }
}

// Exportar instancia singleton
export const stripePaymentProcessor = new StripePaymentProcessor();
