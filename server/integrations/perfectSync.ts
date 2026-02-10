import { getDb } from '../db';
import { products, orders, payments, webhookEvents } from '../../drizzle/schema';
import { eq, desc } from 'drizzle-orm';

export interface SyncEvent {
  id: string;
  type: 'payment' | 'order' | 'product' | 'webhook';
  source: 'stripe' | 'n8n' | 'ollama' | 'internal';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  payload: Record<string, any>;
  timestamp: Date;
  retries: number;
  lastError?: string;
}

export interface SyncResult {
  success: boolean;
  processed: number;
  failed: number;
  duration: number;
  errors: string[];
}

export class PerfectSync {
  private static eventQueue: SyncEvent[] = [];
  private static isProcessing = false;

  /**
   * Initialize perfect synchronization system
   */
  static async initialize(): Promise<void> {
    console.log('[PerfectSync] Initializing synchronization system...');
    
    // Start processing queue
    this.startQueueProcessor();
    
    // Sync existing data
    await this.syncExistingData();
    
    console.log('[PerfectSync] Synchronization system initialized');
  }

  /**
   * Queue a sync event
   */
  static async queueEvent(
    type: 'payment' | 'order' | 'product' | 'webhook',
    source: 'stripe' | 'n8n' | 'ollama' | 'internal',
    status: 'pending' | 'processing' | 'completed' | 'failed',
    payload: Record<string, any>
  ): Promise<void> {
    const syncEvent: SyncEvent = {
      id: `sync_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type,
      source,
      status,
      payload,
      timestamp: new Date(),
      retries: 0,
    };

    this.eventQueue.push(syncEvent);
    console.log(`[PerfectSync] Event queued: ${syncEvent.type} from ${syncEvent.source}`);
  }

  /**
   * Start processing the event queue
   */
  private static startQueueProcessor(): void {
    setInterval(async () => {
      if (this.isProcessing || this.eventQueue.length === 0) {
        return;
      }

      this.isProcessing = true;

      try {
        const event = this.eventQueue.shift();
        if (event) {
          await this.processEvent(event);
        }
      } catch (error) {
        console.error('[PerfectSync] Queue processor error:', error);
      } finally {
        this.isProcessing = false;
      }
    }, 1000);
  }

  /**
   * Process a single sync event
   */
  private static async processEvent(event: SyncEvent): Promise<void> {
    try {
      event.status = 'processing';

      switch (event.type) {
        case 'payment':
          await this.syncPayment(event);
          break;
        case 'order':
          await this.syncOrder(event);
          break;
        case 'product':
          await this.syncProduct(event);
          break;
        case 'webhook':
          await this.syncWebhook(event);
          break;
      }

      event.status = 'completed';
      console.log(`[PerfectSync] Event processed: ${event.id}`);
    } catch (error) {
      event.retries++;
      event.lastError = error instanceof Error ? error.message : String(error);

      if (event.retries < 3) {
        event.status = 'pending';
        this.eventQueue.push(event);
        console.log(`[PerfectSync] Event requeued: ${event.id} (retry ${event.retries})`);
      } else {
        event.status = 'failed';
        console.error(`[PerfectSync] Event failed after retries: ${event.id}`, error);
      }
    }
  }

  /**
   * Sync payment event
   */
  private static async syncPayment(event: SyncEvent): Promise<void> {
    const db = await getDb();
    if (!db) throw new Error('Database unavailable');

    const { stripePaymentId, amount, currency, email, productId } = event.payload;

    // Record webhook event
    await db.insert(webhookEvents).values({
      source: event.source as 'stripe' | 'n8n' | 'make',
      eventId: event.id,
      eventType: 'payment.completed',
      payload: event.payload,
      processed: true,
    });

    // Trigger n8n workflow if available
    if (event.source === 'stripe') {
      await this.triggerN8nWorkflow('payment_completed', {
        stripePaymentId,
        amount,
        currency,
        email,
        productId,
      });
    }

    // Generate AI response if needed
    if (productId) {
      await this.generateOllamaResponse({
        type: 'payment_confirmation',
        productId,
        email,
        amount,
      });
    }
  }

  /**
   * Sync order event
   */
  private static async syncOrder(event: SyncEvent): Promise<void> {
    const db = await getDb();
    if (!db) throw new Error('Database unavailable');

    const { orderId, userId, productId, status } = event.payload;

    // Record webhook event
    await db.insert(webhookEvents).values({
      source: event.source as 'stripe' | 'n8n' | 'make',
      eventId: event.id,
      eventType: 'order.updated',
      payload: event.payload,
      processed: true,
    });

    // Sync with n8n
    await this.triggerN8nWorkflow('order_updated', {
      orderId,
      userId,
      productId,
      status,
    });
  }

  /**
   * Sync product event
   */
  private static async syncProduct(event: SyncEvent): Promise<void> {
    const db = await getDb();
    if (!db) throw new Error('Database unavailable');

    const { productId, name, price, category, stripeLink } = event.payload;

    // Update product if exists
    if (productId) {
      await db
        .update(products)
        .set({
          name: name || undefined,
          price: price ? price.toString() : undefined,
          category: category || undefined,
          stripeLink: stripeLink || undefined,
          updatedAt: new Date(),
        })
        .where(eq(products.id, productId));
    }

    // Record webhook event
    await db.insert(webhookEvents).values({
      source: event.source as 'stripe' | 'n8n' | 'make',
      eventId: event.id,
      eventType: 'product.updated',
      payload: event.payload,
      processed: true,
    });
  }

  /**
   * Sync webhook event
   */
  private static async syncWebhook(event: SyncEvent): Promise<void> {
    const db = await getDb();
    if (!db) throw new Error('Database unavailable');

    // Record webhook event
    await db.insert(webhookEvents).values({
      source: event.source as 'stripe' | 'n8n' | 'make',
      eventId: event.id,
      eventType: event.payload.eventType || 'unknown',
      payload: event.payload,
      processed: true,
    });
  }

  /**
   * Trigger n8n workflow
   */
  private static async triggerN8nWorkflow(
    workflowType: string,
    data: Record<string, any>
  ): Promise<void> {
    try {
      const n8nUrl = process.env.N8N_API_URL || 'http://localhost:5678/api/v1';
      const n8nKey = process.env.N8N_API_KEY;

      if (!n8nKey) {
        console.warn('[PerfectSync] N8N API key not configured');
        return;
      }

      const response = await fetch(`${n8nUrl}/workflows/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${n8nKey}`,
        },
        body: JSON.stringify({
          workflowType,
          data,
          timestamp: new Date().toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error(`N8N API error: ${response.statusText}`);
      }

      console.log(`[PerfectSync] N8N workflow triggered: ${workflowType}`);
    } catch (error) {
      console.error('[PerfectSync] N8N workflow trigger failed:', error);
    }
  }

  /**
   * Generate Ollama response
   */
  private static async generateOllamaResponse(data: Record<string, any>): Promise<Record<string, any> | void> {
    try {
      const ollamaUrl = process.env.OLLAMA_API_URL || 'http://localhost:11434';

      const prompt = this.buildOllamaPrompt(data);

      const response = await fetch(`${ollamaUrl}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'mistral',
          prompt,
          stream: false,
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.statusText}`);
      }

      const result = await response.json() as Record<string, any>;
      console.log(`[PerfectSync] Ollama response generated for ${data.type}`);
      return result as Record<string, any>;
    } catch (error) {
      console.warn('[PerfectSync] Ollama response generation failed:', error);
    }
  }

  /**
   * Build Ollama prompt
   */
  private static buildOllamaPrompt(data: Record<string, any>): string {
    switch (data.type) {
      case 'payment_confirmation':
        return `Generate a professional payment confirmation email for:
Product: ${data.productId}
Email: ${data.email}
Amount: $${data.amount}

Keep it concise and friendly.`;

      case 'order_update':
        return `Generate an order update notification for:
Order ID: ${data.orderId}
Status: ${data.status}

Keep it professional and brief.`;

      default:
        return 'Generate a response for the following data: ' + JSON.stringify(data);
    }
  }

  /**
   * Sync existing data from database
   */
  private static async syncExistingData(): Promise<void> {
    const db = await getDb();
    if (!db) return;

    try {
      // Sync unprocessed webhook events
      const unprocessedEvents = await db
        .select()
        .from(webhookEvents)
        .where(eq(webhookEvents.processed, false))
        .limit(100);

      for (const event of unprocessedEvents) {
        await this.queueEvent(
          'webhook',
          event.source as 'stripe' | 'n8n' | 'ollama' | 'internal',
          'pending',
          event.payload as Record<string, any>
        );
      }

      console.log(`[PerfectSync] Queued ${unprocessedEvents.length} unprocessed events`);
    } catch (error) {
      console.error('[PerfectSync] Error syncing existing data:', error);
    }
  }

  /**
   * Get sync statistics
   */
  static async getStatistics(): Promise<{
    queuedEvents: number;
    isProcessing: boolean;
    totalProcessed: number;
    lastSync: Date | null;
  }> {
    const db = await getDb();
    if (!db) {
      return {
        queuedEvents: this.eventQueue.length,
        isProcessing: this.isProcessing,
        totalProcessed: 0,
        lastSync: null,
      };
    }

    const webhookCount = await db
      .select()
      .from(webhookEvents)
      .limit(1);

    return {
      queuedEvents: this.eventQueue.length,
      isProcessing: this.isProcessing,
      totalProcessed: webhookCount.length,
      lastSync: webhookCount.length > 0 ? webhookCount[0].createdAt : null,
    };
  }

  /**
   * Force sync all pending events
   */
  static async forceSyncAll(): Promise<SyncResult> {
    const startTime = Date.now();
    let processed = 0;
    let failed = 0;
    const errors: string[] = [];

    try {
      while (this.eventQueue.length > 0) {
        const event = this.eventQueue.shift();
        if (event) {
          try {
            await this.processEvent(event);
            processed++;
          } catch (error) {
            failed++;
            errors.push(error instanceof Error ? error.message : String(error));
          }
        }
      }
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }

    return {
      success: failed === 0,
      processed,
      failed,
      duration: Date.now() - startTime,
      errors,
    };
  }
}
