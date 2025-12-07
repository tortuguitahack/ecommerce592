import { describe, it, expect, beforeEach } from 'vitest';
import { AdvancedPaymentProcessor } from '../advancedPaymentProcessor';

describe('Advanced Payment Processor', () => {
  let processor: AdvancedPaymentProcessor;

  beforeEach(async () => {
    processor = new AdvancedPaymentProcessor();
    await processor.initialize();
  });

  describe('Inicialización', () => {
    it('debe inicializar correctamente', async () => {
      expect(processor).toBeDefined();
    });
  });

  describe('Pagos con Tarjeta de Crédito', () => {
    it('debe procesar pago con tarjeta de crédito válida', async () => {
      const payment = await processor.processCardPayment(
        100,
        'USD',
        {
          cardNumber: '4111111111111111',
          cardHolder: 'Diego Cortez',
          expiryMonth: 12,
          expiryYear: 2026,
          cvv: '123',
          cardType: 'credit',
        },
        'Pago de prueba'
      );

      expect(payment.status).toBe('completed');
      expect(payment.method).toBe('credit_card');
      expect(payment.amount).toBe(100);
      expect(payment.cardLast4).toBe('1111');
      expect(payment.notification).toBeDefined();
    });

    it('debe rechazar tarjeta expirada', async () => {
      const payment = await processor.processCardPayment(
        100,
        'USD',
        {
          cardNumber: '4111111111111111',
          cardHolder: 'Diego Cortez',
          expiryMonth: 1,
          expiryYear: 2020,
          cvv: '123',
          cardType: 'credit',
        }
      );

      expect(payment.status).toBe('failed');
    });

    it('debe rechazar CVV inválido', async () => {
      const payment = await processor.processCardPayment(
        100,
        'USD',
        {
          cardNumber: '4111111111111111',
          cardHolder: 'Diego Cortez',
          expiryMonth: 12,
          expiryYear: 2026,
          cvv: '12',
          cardType: 'credit',
        }
      );

      expect(payment.status).toBe('failed');
    });
  });

  describe('Pagos con Tarjeta de Débito', () => {
    it('debe procesar pago con tarjeta de débito válida', async () => {
      const payment = await processor.processCardPayment(
        50,
        'USD',
        {
          cardNumber: '5555555555554444',
          cardHolder: 'Diego Cortez',
          expiryMonth: 6,
          expiryYear: 2026,
          cvv: '456',
          cardType: 'debit',
        }
      );

      expect(payment.status).toBe('completed');
      expect(payment.method).toBe('debit_card');
      expect(payment.amount).toBe(50);
    });
  });

  describe('Códigos QR', () => {
    it('debe generar código QR válido', async () => {
      const result = await processor.generateQRPayment(
        100,
        'USD',
        'Diego Cortez',
        'Pago QR'
      );

      expect(result.qrCode).toBeDefined();
      expect(result.qrCode).toContain('data:image/png');
      expect(result.paymentId).toBeDefined();
    });

    it('debe procesar pago desde código QR', async () => {
      const qrResult = await processor.generateQRPayment(
        200,
        'USD',
        'Diego Cortez'
      );

      const payment = await processor.processQRPayment(
        qrResult.paymentId,
        {
          cardNumber: '4111111111111111',
          cardHolder: 'Cliente',
          expiryMonth: 12,
          expiryYear: 2026,
          cvv: '123',
          cardType: 'credit',
        }
      );

      expect(payment.status).toBe('completed');
      expect(payment.method).toBe('qr_code');
      expect(payment.amount).toBe(200);
    });
  });

  describe('Links de Pago', () => {
    it('debe crear link de pago válido', () => {
      const link = processor.createPaymentLink(
        150,
        'USD',
        'Diego Cortez',
        'Pago por servicios',
        24
      );

      expect(link.id).toBeDefined();
      expect(link.amount).toBe(150);
      expect(link.currency).toBe('USD');
      expect(link.status).toBe('active');
      expect(link.url).toBeDefined();
    });

    it('debe procesar pago desde link válido', async () => {
      const link = processor.createPaymentLink(
        300,
        'USD',
        'Diego Cortez'
      );

      const payment = await processor.processPaymentLink(
        link.id,
        {
          cardNumber: '4111111111111111',
          cardHolder: 'Cliente',
          expiryMonth: 12,
          expiryYear: 2026,
          cvv: '123',
          cardType: 'credit',
        }
      );

      expect(payment.status).toBe('completed');
      expect(payment.method).toBe('payment_link');
      expect(payment.amount).toBe(300);
    });
  });

  describe('Notificaciones', () => {
    it('debe enviar notificación de pago', async () => {
      const payment = await processor.processCardPayment(
        100,
        'USD',
        {
          cardNumber: '4111111111111111',
          cardHolder: 'Diego Cortez',
          expiryMonth: 12,
          expiryYear: 2026,
          cvv: '123',
          cardType: 'credit',
        }
      );

      if (payment.notification) {
        const sent = await processor.sendPaymentNotification(payment);
        expect(sent).toBe(true);
        expect(payment.notification.sent).toBe(true);
      }
    });

    it('debe procesar cola de notificaciones', async () => {
      await processor.processCardPayment(100, 'USD', {
        cardNumber: '4111111111111111',
        cardHolder: 'Diego Cortez',
        expiryMonth: 12,
        expiryYear: 2026,
        cvv: '123',
        cardType: 'credit',
      });

      const processed = await processor.processNotificationQueue();
      expect(processed).toBeGreaterThan(0);
    });
  });

  describe('Historial y Estadísticas', () => {
    it('debe obtener pago por ID', async () => {
      const payment = await processor.processCardPayment(
        100,
        'USD',
        {
          cardNumber: '4111111111111111',
          cardHolder: 'Diego Cortez',
          expiryMonth: 12,
          expiryYear: 2026,
          cvv: '123',
          cardType: 'credit',
        }
      );

      const retrieved = processor.getPayment(payment.id);
      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe(payment.id);
      expect(retrieved?.amount).toBe(100);
    });

    it('debe obtener historial de pagos', async () => {
      await processor.processCardPayment(100, 'USD', {
        cardNumber: '4111111111111111',
        cardHolder: 'Diego Cortez',
        expiryMonth: 12,
        expiryYear: 2026,
        cvv: '123',
        cardType: 'credit',
      });

      const history = processor.getPaymentHistory(10);
      expect(history.length).toBeGreaterThan(0);
    });

    it('debe calcular estadísticas correctamente', async () => {
      await processor.processCardPayment(100, 'USD', {
        cardNumber: '4111111111111111',
        cardHolder: 'Diego Cortez',
        expiryMonth: 12,
        expiryYear: 2026,
        cvv: '123',
        cardType: 'credit',
      });

      const stats = processor.getPaymentStats();
      expect(stats.totalPayments).toBeGreaterThan(0);
      expect(stats.completedPayments).toBeGreaterThanOrEqual(0);
      expect(stats.successRate).toBeGreaterThanOrEqual(0);
      expect(stats.successRate).toBeLessThanOrEqual(100);
      expect(stats.totalAmount).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Cancelación y Reembolsos', () => {
    it('debe cancelar pago pendiente', async () => {
      const qrResult = await processor.generateQRPayment(
        100,
        'USD',
        'Diego Cortez'
      );

      const cancelled = processor.cancelPayment(qrResult.paymentId);
      expect(cancelled).toBe(true);

      const payment = processor.getPayment(qrResult.paymentId);
      expect(payment?.status).toBe('failed');
    });

    it('debe procesar reembolso', async () => {
      const payment = await processor.processCardPayment(
        100,
        'USD',
        {
          cardNumber: '4111111111111111',
          cardHolder: 'Diego Cortez',
          expiryMonth: 12,
          expiryYear: 2026,
          cvv: '123',
          cardType: 'credit',
        }
      );

      const refunded = processor.refundPayment(payment.id);
      expect(refunded).toBe(true);

      const updated = processor.getPayment(payment.id);
      expect(updated?.status).toBe('failed');
    });
  });

  describe('Links de Pago Activos', () => {
    it('debe obtener links activos', () => {
      processor.createPaymentLink(100, 'USD', 'Diego Cortez');
      processor.createPaymentLink(200, 'USD', 'Diego Cortez');

      const activeLinks = processor.getActivePaymentLinks();
      expect(activeLinks.length).toBeGreaterThanOrEqual(2);
      expect(activeLinks.every((l) => l.status === 'active')).toBe(true);
    });

    it('debe obtener link específico', () => {
      const link = processor.createPaymentLink(100, 'USD', 'Diego Cortez');
      const retrieved = processor.getPaymentLink(link.id);

      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe(link.id);
      expect(retrieved?.amount).toBe(100);
    });
  });
});
