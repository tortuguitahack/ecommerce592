import { describe, it, expect } from 'vitest';
import {
  STRIPE_CHECKOUT_LINKS,
  getCheckoutLink,
  getAllCheckoutLinks,
  getCheckoutLinkByProductId,
  getPaymentUrl,
  recordPaymentEvent,
  getPaymentEvents,
  getPaymentStats,
  getMostPopularCheckoutLink,
} from '../stripeCheckoutLinks';

describe('Stripe Checkout Links', () => {
  it('should have 6 checkout links', () => {
    expect(STRIPE_CHECKOUT_LINKS).toHaveLength(6);
  });

  it('should get all checkout links', () => {
    const links = getAllCheckoutLinks();
    expect(links).toHaveLength(6);
    expect(links[0].name).toContain('Apollo IA Workflow');
  });

  it('should get checkout link by ID', () => {
    const link = getCheckoutLink('link_1');
    expect(link).toBeDefined();
    expect(link?.price).toBe('99.99');
  });

  it('should get checkout link by product ID', () => {
    const link = getCheckoutLinkByProductId(1);
    expect(link).toBeDefined();
    expect(link?.id).toBe('link_1');
  });

  it('should get payment URL for product', () => {
    const url = getPaymentUrl(1);
    expect(url).toBe('https://buy.stripe.com/5kQ00j2LRdDs8aLfgM9Ve0c');
  });

  it('should record payment event', () => {
    const event = recordPaymentEvent({
      linkId: 'link_1',
      productId: 1,
      status: 'initiated',
      amount: '99.99',
      currency: 'USD',
    });

    expect(event.id).toBeDefined();
    expect(event.status).toBe('initiated');
    expect(event.timestamp).toBeInstanceOf(Date);
  });

  it('should record multiple payment events', () => {
    recordPaymentEvent({
      linkId: 'link_1',
      productId: 1,
      status: 'initiated',
      amount: '99.99',
      currency: 'USD',
    });

    recordPaymentEvent({
      linkId: 'link_1',
      productId: 1,
      status: 'completed',
      amount: '99.99',
      currency: 'USD',
    });

    const events = getPaymentEvents({ linkId: 'link_1' });
    expect(events.length).toBeGreaterThanOrEqual(2);
  });

  it('should get payment stats', () => {
    recordPaymentEvent({
      linkId: 'link_1',
      productId: 1,
      status: 'completed',
      amount: '99.99',
      currency: 'USD',
    });

    const stats = getPaymentStats();
    expect(stats.completed).toBeGreaterThan(0);
    expect(stats.totalRevenue).toBeDefined();
  });

  it('should validate checkout link URL', () => {
    const validUrl = 'https://buy.stripe.com/5kQ00j2LRdDs8aLfgM9Ve0c';
    const invalidUrl = 'https://invalid.com';

    expect(STRIPE_CHECKOUT_LINKS.some((link) => link.url === validUrl)).toBe(true);
    expect(STRIPE_CHECKOUT_LINKS.some((link) => link.url === invalidUrl)).toBe(false);
  });

  it('should have correct prices for all links', () => {
    const expectedPrices = ['99.99', '109.99', '119.99', '129.99', '139.99', '149.99'];
    const actualPrices = STRIPE_CHECKOUT_LINKS.map((link) => link.price);

    expect(actualPrices).toEqual(expectedPrices);
  });

  it('should track payment events by product', () => {
    recordPaymentEvent({
      linkId: 'link_2',
      productId: 2,
      status: 'completed',
      amount: '109.99',
      currency: 'USD',
    });

    const events = getPaymentEvents({ productId: 2 });
    expect(events.some((e) => e.productId === 2)).toBe(true);
  });

  it('should get most popular checkout link', () => {
    // Record multiple events for link_1
    for (let i = 0; i < 3; i++) {
      recordPaymentEvent({
        linkId: 'link_1',
        productId: 1,
        status: 'completed',
        amount: '99.99',
        currency: 'USD',
      });
    }

    // Record one event for link_2
    recordPaymentEvent({
      linkId: 'link_2',
      productId: 2,
      status: 'completed',
      amount: '109.99',
      currency: 'USD',
    });

    const mostPopular = getMostPopularCheckoutLink();
    expect(mostPopular).toBeDefined();
    expect(mostPopular?.link.id).toBe('link_1');
  });

  it('should filter payment events by status', () => {
    recordPaymentEvent({
      linkId: 'link_1',
      productId: 1,
      status: 'completed',
      amount: '99.99',
      currency: 'USD',
    });

    recordPaymentEvent({
      linkId: 'link_1',
      productId: 1,
      status: 'failed',
      amount: '99.99',
      currency: 'USD',
    });

    const completedEvents = getPaymentEvents({ status: 'completed' });
    expect(completedEvents.some((e) => e.status === 'completed')).toBe(true);
  });
});
