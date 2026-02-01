/**
 * Servicio de integración de links de pago de Stripe
 * Gestiona los 6 links de checkout de Stripe proporcionados
 */

export interface StripeCheckoutLink {
  id: string;
  url: string;
  name: string;
  description: string;
  price: string;
  currency: string;
  productIds: number[];
}

// Links de pago de Stripe reales
export const STRIPE_CHECKOUT_LINKS: StripeCheckoutLink[] = [
  {
    id: 'link_1',
    url: 'https://buy.stripe.com/5kQ00j2LRdDs8aLfgM9Ve0c',
    name: 'Apollo IA Workflow Premium 1000',
    description: 'Producto digital premium Apollo Peak – Gana pasivo con IA',
    price: '99.99',
    currency: 'USD',
    productIds: [1],
  },
  {
    id: 'link_2',
    url: 'https://buy.stripe.com/4gM14n5Y3eHw2Qr1pW9Ve0b',
    name: 'Apollo IA Workflow Premium 999',
    description: 'Producto digital premium Apollo Peak – Gana pasivo con IA',
    price: '109.99',
    currency: 'USD',
    productIds: [2],
  },
  {
    id: 'link_3',
    url: 'https://buy.stripe.com/4gMcN5bin1UK62D4C89Ve0a',
    name: 'Apollo IA Workflow Premium 998',
    description: 'Producto digital premium Apollo Peak – Gana pasivo con IA',
    price: '119.99',
    currency: 'USD',
    productIds: [3],
  },
  {
    id: 'link_4',
    url: 'https://buy.stripe.com/14A14nbin8j862D6Kg9Ve09',
    name: 'Apollo IA Workflow Premium 997',
    description: 'Producto digital premium Apollo Peak – Gana pasivo con IA',
    price: '129.99',
    currency: 'USD',
    productIds: [4],
  },
  {
    id: 'link_5',
    url: 'https://buy.stripe.com/eVqbJ1gCHdDsdv5fgM9Ve08',
    name: 'Apollo IA Workflow Premium 996',
    description: 'Producto digital premium Apollo Peak – Gana pasivo con IA',
    price: '139.99',
    currency: 'USD',
    productIds: [5],
  },
  {
    id: 'link_6',
    url: 'https://buy.stripe.com/bJe28rbinczo3Uv5Gc9Ve01',
    name: 'Apollo IA Workflow Premium 995',
    description: 'Producto digital premium Apollo Peak – Gana pasivo con IA',
    price: '149.99',
    currency: 'USD',
    productIds: [6],
  },
];

/**
 * Obtiene un link de pago por ID
 */
export function getCheckoutLink(id: string): StripeCheckoutLink | undefined {
  return STRIPE_CHECKOUT_LINKS.find((link) => link.id === id);
}

/**
 * Obtiene todos los links de pago
 */
export function getAllCheckoutLinks(): StripeCheckoutLink[] {
  return STRIPE_CHECKOUT_LINKS;
}

/**
 * Obtiene un link de pago por ID de producto
 */
export function getCheckoutLinkByProductId(productId: number): StripeCheckoutLink | undefined {
  return STRIPE_CHECKOUT_LINKS.find((link) => link.productIds.includes(productId));
}

/**
 * Valida si un link de pago es válido
 */
export function isValidCheckoutLink(url: string): boolean {
  return STRIPE_CHECKOUT_LINKS.some((link) => link.url === url);
}

/**
 * Obtiene la URL de pago para un producto
 */
export function getPaymentUrl(productId: number): string | null {
  const link = getCheckoutLinkByProductId(productId);
  return link ? link.url : null;
}

/**
 * Registra un evento de pago
 */
export interface PaymentEvent {
  id: string;
  linkId: string;
  productId: number;
  timestamp: Date;
  status: 'initiated' | 'completed' | 'failed' | 'cancelled';
  amount: string;
  currency: string;
  sessionId?: string;
  customerId?: string;
  metadata?: Record<string, any>;
}

// Almacenamiento en memoria de eventos de pago (en producción usar BD)
const paymentEvents: PaymentEvent[] = [];

/**
 * Registra un evento de pago
 */
export function recordPaymentEvent(event: Omit<PaymentEvent, 'id' | 'timestamp'>): PaymentEvent {
  const paymentEvent: PaymentEvent = {
    ...event,
    id: `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    timestamp: new Date(),
  };

  paymentEvents.push(paymentEvent);
  return paymentEvent;
}

/**
 * Obtiene eventos de pago
 */
export function getPaymentEvents(filters?: {
  linkId?: string;
  productId?: number;
  status?: PaymentEvent['status'];
  limit?: number;
}): PaymentEvent[] {
  let filtered = [...paymentEvents];

  if (filters?.linkId) {
    filtered = filtered.filter((e) => e.linkId === filters.linkId);
  }

  if (filters?.productId) {
    filtered = filtered.filter((e) => e.productId === filters.productId);
  }

  if (filters?.status) {
    filtered = filtered.filter((e) => e.status === filters.status);
  }

  if (filters?.limit) {
    filtered = filtered.slice(-filters.limit);
  }

  return filtered;
}

/**
 * Obtiene estadísticas de pagos
 */
export function getPaymentStats() {
  const total = paymentEvents.length;
  const completed = paymentEvents.filter((e) => e.status === 'completed').length;
  const failed = paymentEvents.filter((e) => e.status === 'failed').length;
  const cancelled = paymentEvents.filter((e) => e.status === 'cancelled').length;
  const initiated = paymentEvents.filter((e) => e.status === 'initiated').length;

  const totalRevenue = paymentEvents
    .filter((e) => e.status === 'completed')
    .reduce((sum, e) => sum + parseFloat(e.amount), 0);

  return {
    total,
    completed,
    failed,
    cancelled,
    initiated,
    totalRevenue: totalRevenue.toFixed(2),
    conversionRate: total > 0 ? ((completed / total) * 100).toFixed(2) : '0.00',
  };
}

/**
 * Obtiene el link de pago más popular
 */
export function getMostPopularCheckoutLink(): { link: StripeCheckoutLink; count: number } | null {
  const linkStats = new Map<string, number>();

  paymentEvents.forEach((event) => {
    linkStats.set(event.linkId, (linkStats.get(event.linkId) || 0) + 1);
  });

  let mostPopular: { linkId: string; count: number } | null = null;

  linkStats.forEach((count, linkId) => {
    if (!mostPopular || count > mostPopular.count) {
      mostPopular = { linkId, count };
    }
  });

  if (!mostPopular) return null;

  const link = getCheckoutLink((mostPopular as any).linkId);
  return link ? { link, count: (mostPopular as any).count } : null;
}
