/**
 * ADVANCED PAYMENT PROCESSOR
 * Sistema experto de pagos: Tarjetas (crédito/débito), QR, Links + Notificaciones
 */

import QRCode from 'qrcode';

interface CardPayment {
  cardNumber: string;
  cardHolder: string;
  expiryMonth: number;
  expiryYear: number;
  cvv: string;
  cardType: 'credit' | 'debit';
}

interface Payment {
  id: string;
  method: 'credit_card' | 'debit_card' | 'qr_code' | 'payment_link';
  amount: number;
  currency: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  cardLast4?: string;
  qrCode?: string;
  paymentLinkId?: string;
  timestamp: Date;
  notification?: {
    sent: boolean;
    channel: 'email' | 'sms' | 'push' | 'in_app';
    sentAt?: Date;
    message: string;
  };
}

interface PaymentLink {
  id: string;
  amount: number;
  currency: string;
  description: string;
  recipientName: string;
  expiresAt: Date;
  createdAt: Date;
  status: 'active' | 'expired' | 'completed';
  url: string;
}

export class AdvancedPaymentProcessor {
  private payments: Map<string, Payment> = new Map();
  private paymentLinks: Map<string, PaymentLink> = new Map();
  private notificationQueue: Payment[] = [];

  async initialize(): Promise<void> {
    console.log('🚀 Inicializando Advanced Payment Processor...');
    console.log('✅ Procesador de pagos listo');
  }

  /**
   * Procesar pago con tarjeta
   */
  async processCardPayment(
    amount: number,
    currency: string,
    card: CardPayment,
    description?: string
  ): Promise<Payment> {
    const paymentId = `cc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    console.log(`💳 Procesando pago con tarjeta ${card.cardType}`);
    console.log(`💰 Monto: ${currency} ${amount}`);

    const payment: Payment = {
      id: paymentId,
      method: card.cardType === 'credit' ? 'credit_card' : 'debit_card',
      amount,
      currency,
      status: 'processing',
      cardLast4: card.cardNumber.slice(-4),
      timestamp: new Date(),
    };

    try {
      if (!this.validateCard(card)) {
        throw new Error('Tarjeta inválida');
      }

      await this.simulateCardProcessing(amount);

      payment.status = 'completed';
      payment.notification = {
        sent: false,
        channel: 'in_app',
        message: `✅ Pago de ${currency} ${amount} completado con tarjeta ****${card.cardNumber.slice(-4)}`,
      };

      console.log(`✅ Pago completado: ${paymentId}`);
    } catch (error) {
      payment.status = 'failed';
      payment.notification = {
        sent: false,
        channel: 'in_app',
        message: `❌ Error procesando pago: ${error instanceof Error ? error.message : 'Error desconocido'}`,
      };
      console.error(`❌ Error: ${error}`);
    }

    this.payments.set(paymentId, payment);
    this.notificationQueue.push(payment);

    return payment;
  }

  /**
   * Generar código QR para pago
   */
  async generateQRPayment(
    amount: number,
    currency: string,
    recipientName: string,
    description?: string
  ): Promise<{ qrCode: string; paymentId: string }> {
    const paymentId = `qr-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    console.log(`📱 Generando código QR para pago`);
    console.log(`💰 Monto: ${currency} ${amount}`);

    const qrData = JSON.stringify({
      paymentId,
      amount,
      currency,
      recipientName,
      description,
      timestamp: new Date().toISOString(),
    });

    try {
      const qrCode = (await QRCode.toDataURL(qrData, {
        errorCorrectionLevel: 'H',
        type: 'image/png',
        margin: 1,
        width: 300,
      } as any)) as unknown as string;

      const payment: Payment = {
        id: paymentId,
        method: 'qr_code',
        amount,
        currency,
        status: 'pending',
        qrCode,
        timestamp: new Date(),
      };

      this.payments.set(paymentId, payment);

      console.log(`✅ Código QR generado: ${paymentId}`);

      return { qrCode, paymentId };
    } catch (error) {
      throw new Error(`Error generando código QR: ${error}`);
    }
  }

  /**
   * Crear link de pago dinámico
   */
  createPaymentLink(
    amount: number,
    currency: string,
    recipientName: string,
    description?: string,
    expirationHours: number = 24
  ): PaymentLink {
    const linkId = `link-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    console.log(`🔗 Creando link de pago`);
    console.log(`💰 Monto: ${currency} ${amount}`);

    const expiresAt = new Date(Date.now() + expirationHours * 60 * 60 * 1000);
    const paymentLink: PaymentLink = {
      id: linkId,
      amount,
      currency,
      description: description || `Pago de ${currency} ${amount}`,
      recipientName,
      expiresAt,
      createdAt: new Date(),
      status: 'active',
      url: `https://tu-dominio.com/pay/${linkId}`,
    };

    this.paymentLinks.set(linkId, paymentLink);

    console.log(`✅ Link de pago creado: ${paymentLink.url}`);

    return paymentLink;
  }

  /**
   * Procesar pago desde código QR
   */
  async processQRPayment(paymentId: string, card: CardPayment): Promise<Payment> {
    console.log(`📱 Procesando pago QR: ${paymentId}`);

    const payment = this.payments.get(paymentId);
    if (!payment) {
      throw new Error('Pago QR no encontrado');
    }

    if (payment.method !== 'qr_code') {
      throw new Error('No es un pago QR válido');
    }

    try {
      if (!this.validateCard(card)) {
        throw new Error('Tarjeta inválida');
      }

      await this.simulateCardProcessing(payment.amount);

      payment.status = 'completed';
      payment.cardLast4 = card.cardNumber.slice(-4);

      payment.notification = {
        sent: false,
        channel: 'push',
        message: `✅ Pago QR de ${payment.currency} ${payment.amount} completado`,
      };

      console.log(`✅ Pago QR completado: ${paymentId}`);
    } catch (error) {
      payment.status = 'failed';
      payment.notification = {
        sent: false,
        channel: 'in_app',
        message: `❌ Error procesando pago QR: ${error instanceof Error ? error.message : 'Error desconocido'}`,
      };
      console.error(`❌ Error: ${error}`);
    }

    this.notificationQueue.push(payment);

    return payment;
  }

  /**
   * Procesar pago desde link
   */
  async processPaymentLink(linkId: string, card: CardPayment): Promise<Payment> {
    console.log(`🔗 Procesando pago desde link: ${linkId}`);

    const paymentLink = this.paymentLinks.get(linkId);
    if (!paymentLink) {
      throw new Error('Link de pago no encontrado');
    }

    if (paymentLink.status !== 'active') {
      throw new Error('Link de pago no está activo');
    }

    if (new Date() > paymentLink.expiresAt) {
      paymentLink.status = 'expired';
      throw new Error('Link de pago ha expirado');
    }

    try {
      if (!this.validateCard(card)) {
        throw new Error('Tarjeta inválida');
      }

      await this.simulateCardProcessing(paymentLink.amount);

      const paymentId = `link-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const payment: Payment = {
        id: paymentId,
        method: 'payment_link',
        amount: paymentLink.amount,
        currency: paymentLink.currency,
        status: 'completed',
        cardLast4: card.cardNumber.slice(-4),
        paymentLinkId: linkId,
        timestamp: new Date(),
      };

      payment.notification = {
        sent: false,
        channel: 'email',
        message: `✅ Pago recibido: ${paymentLink.currency} ${paymentLink.amount} - ${paymentLink.description}`,
      };

      this.payments.set(paymentId, payment);
      paymentLink.status = 'completed';

      console.log(`✅ Pago desde link completado: ${paymentId}`);

      this.notificationQueue.push(payment);

      return payment;
    } catch (error) {
      const paymentId = `link-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const payment: Payment = {
        id: paymentId,
        method: 'payment_link',
        amount: paymentLink.amount,
        currency: paymentLink.currency,
        status: 'failed',
        paymentLinkId: linkId,
        timestamp: new Date(),
      };

      payment.notification = {
        sent: false,
        channel: 'in_app',
        message: `❌ Error procesando pago: ${error instanceof Error ? error.message : 'Error desconocido'}`,
      };

      this.payments.set(paymentId, payment);
      this.notificationQueue.push(payment);

      console.error(`❌ Error: ${error}`);

      throw error;
    }
  }

  /**
   * Enviar notificación de pago
   */
  async sendPaymentNotification(payment: Payment): Promise<boolean> {
    if (!payment.notification) {
      return false;
    }

    console.log(`📢 Enviando notificación por ${payment.notification.channel}`);
    console.log(`📝 Mensaje: ${payment.notification.message}`);

    try {
      switch (payment.notification.channel) {
        case 'email':
          console.log(`📧 Email enviado`);
          break;
        case 'sms':
          console.log(`📱 SMS enviado`);
          break;
        case 'push':
          console.log(`🔔 Push notification enviada`);
          break;
        case 'in_app':
          console.log(`💬 Notificación in-app mostrada`);
          break;
      }

      payment.notification.sent = true;
      payment.notification.sentAt = new Date();

      console.log(`✅ Notificación enviada`);
      return true;
    } catch (error) {
      console.error(`❌ Error enviando notificación: ${error}`);
      return false;
    }
  }

  /**
   * Procesar cola de notificaciones
   */
  async processNotificationQueue(): Promise<number> {
    let processed = 0;

    while (this.notificationQueue.length > 0) {
      const payment = this.notificationQueue.shift();
      if (payment) {
        const sent = await this.sendPaymentNotification(payment);
        if (sent) {
          processed++;
        }
      }
    }

    return processed;
  }

  /**
   * Validar tarjeta
   */
  private validateCard(card: CardPayment): boolean {
    if (!card.cardNumber || card.cardNumber.length < 13) {
      return false;
    }

    const now = new Date();
    const expiryDate = new Date(card.expiryYear, card.expiryMonth - 1);
    if (expiryDate < now) {
      return false;
    }

    if (!card.cvv || card.cvv.length < 3) {
      return false;
    }

    return true;
  }

  /**
   * Simular procesamiento de tarjeta
   */
  private async simulateCardProcessing(amount: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        console.log(`✅ Transacción procesada: ${amount}`);
        resolve();
      }, 1000);
    });
  }

  /**
   * Obtener pago por ID
   */
  getPayment(paymentId: string): Payment | undefined {
    return this.payments.get(paymentId);
  }

  /**
   * Obtener historial de pagos
   */
  getPaymentHistory(limit: number = 10): Payment[] {
    return Array.from(this.payments.values())
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }

  /**
   * Obtener link de pago
   */
  getPaymentLink(linkId: string): PaymentLink | undefined {
    return this.paymentLinks.get(linkId);
  }

  /**
   * Obtener links activos
   */
  getActivePaymentLinks(): PaymentLink[] {
    return Array.from(this.paymentLinks.values())
      .filter((link) => link.status === 'active' && new Date() < link.expiresAt)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  /**
   * Obtener estadísticas de pagos
   */
  getPaymentStats() {
    const payments = Array.from(this.payments.values());
    const completed = payments.filter((p) => p.status === 'completed').length;
    const failed = payments.filter((p) => p.status === 'failed').length;
    const totalAmount = payments.reduce((sum, p) => sum + p.amount, 0);

    const byMethod: Record<string, { count: number; amount: number }> = {};
    for (const payment of payments) {
      if (!byMethod[payment.method]) {
        byMethod[payment.method] = { count: 0, amount: 0 };
      }
      byMethod[payment.method].count++;
      byMethod[payment.method].amount += payment.amount;
    }

    return {
      totalPayments: payments.length,
      completedPayments: completed,
      failedPayments: failed,
      successRate: payments.length > 0 ? (completed / payments.length) * 100 : 0,
      totalAmount,
      averageAmount: completed > 0 ? totalAmount / completed : 0,
      byMethod,
      pendingNotifications: this.notificationQueue.length,
    };
  }

  /**
   * Cancelar pago
   */
  cancelPayment(paymentId: string): boolean {
    const payment = this.payments.get(paymentId);
    if (!payment || payment.status === 'completed') {
      return false;
    }

    payment.status = 'failed';
    payment.notification = {
      sent: false,
      channel: 'in_app',
      message: `❌ Pago cancelado: ${payment.id}`,
    };

    this.notificationQueue.push(payment);
    console.log(`❌ Pago cancelado: ${paymentId}`);

    return true;
  }

  /**
   * Refundar pago
   */
  refundPayment(paymentId: string): boolean {
    const payment = this.payments.get(paymentId);
    if (!payment || payment.status !== 'completed') {
      return false;
    }

    payment.status = 'failed';
    payment.notification = {
      sent: false,
      channel: 'email',
      message: `💰 Reembolso procesado: ${payment.currency} ${payment.amount}`,
    };

    this.notificationQueue.push(payment);
    console.log(`💰 Reembolso procesado: ${paymentId}`);

    return true;
  }
}

export const advancedPaymentProcessor = new AdvancedPaymentProcessor();
