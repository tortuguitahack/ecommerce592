import { eq, desc, and, gte, lte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  workflows,
  transactions,
  subscriptions,
  apiKeys,
  metrics,
  affiliateCommissions,
  events,
  products,
  webhookEvents,
  amazonTrackingIds,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

/**
 * USER OPERATIONS
 */
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

/**
 * WORKFLOW OPERATIONS
 */
export async function getWorkflows() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(workflows).orderBy(desc(workflows.updatedAt));
}

export async function getWorkflowById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(workflows).where(eq(workflows.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getWorkflowByName(name: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(workflows).where(eq(workflows.name, name)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateWorkflowStatus(
  id: number,
  status: "idle" | "running" | "completed" | "failed"
) {
  const db = await getDb();
  if (!db) return false;

  await db.update(workflows).set({ status, updatedAt: new Date() }).where(eq(workflows.id, id));
  return true;
}

export async function recordWorkflowExecution(
  workflowId: number,
  earnings: number,
  executionTime: number,
  success: boolean
) {
  const db = await getDb();
  if (!db) return false;

  const workflow = await getWorkflowById(workflowId);
  if (!workflow) return false;

  const newExecutionCount = workflow.executionCount + 1;
  const newErrorCount = success ? workflow.errorCount : workflow.errorCount + 1;
  const newTotalEarnings = parseFloat(workflow.totalEarnings.toString()) + earnings;

  // Calculate new average execution time
  const currentAvg = workflow.averageExecutionTime || 0;
  const newAvg = Math.round(
    (currentAvg * (newExecutionCount - 1) + executionTime) / newExecutionCount
  );

  await db
    .update(workflows)
    .set({
      executionCount: newExecutionCount,
      errorCount: newErrorCount,
      totalEarnings: newTotalEarnings.toString(),
      averageExecutionTime: newAvg,
      lastRun: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(workflows.id, workflowId));

  return true;
}

/**
 * TRANSACTION OPERATIONS
 */
export async function createTransaction(data: {
  userId: number;
  workflowId?: number;
  productId?: string;
  amount: number;
  currency?: string;
  status?: "pending" | "completed" | "failed" | "refunded";
  stripePaymentIntentId?: string;
  description?: string;
  metadata?: Record<string, any>;
}) {
  const db = await getDb();
  if (!db) return null;

  const result = await db.insert(transactions).values({
    userId: data.userId,
    workflowId: data.workflowId,
    productId: data.productId,
    amount: data.amount.toString(),
    currency: data.currency || "USD",
    status: data.status || "pending",
    stripePaymentIntentId: data.stripePaymentIntentId,
    description: data.description,
    metadata: data.metadata,
  });

  return result;
}

export async function getTransactionsByUserId(userId: number, limit?: number) {
  const db = await getDb();
  if (!db) return [];

  const query = db
    .select()
    .from(transactions)
    .where(eq(transactions.userId, userId))
    .orderBy(desc(transactions.createdAt));

  if (limit) {
    return await query.limit(limit);
  }

  return await query;
}

export async function getTotalEarnings(startDate?: Date, endDate?: Date) {
  const db = await getDb();
  if (!db) return 0;

  let whereCondition = eq(transactions.status, "completed");

  if (startDate && endDate) {
    whereCondition = and(
      eq(transactions.status, "completed"),
      gte(transactions.createdAt, startDate),
      lte(transactions.createdAt, endDate)
    ) as any;
  }

  const result = await db.select().from(transactions).where(whereCondition);
  return result.reduce((sum, t) => sum + parseFloat(t.amount.toString()), 0);
}

/**
 * SUBSCRIPTION OPERATIONS
 */
export async function getSubscriptionByUserId(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function createOrUpdateSubscription(data: {
  userId: number;
  plan: "free" | "pro" | "enterprise" | "basic_membership" | "pro_membership" | "elite_membership";
  status: "active" | "canceled" | "past_due" | "unpaid";
  stripeSubscriptionId?: string;
  stripeCustomerId?: string;
  currentPeriodStart?: Date;
  currentPeriodEnd?: Date;
}) {
  const db = await getDb();
  if (!db) return null;

  const existing = await getSubscriptionByUserId(data.userId);

  if (existing) {
    await db
      .update(subscriptions)
      .set({
        plan: data.plan,
        status: data.status,
        stripeSubscriptionId: data.stripeSubscriptionId,
        stripeCustomerId: data.stripeCustomerId,
        currentPeriodStart: data.currentPeriodStart,
        currentPeriodEnd: data.currentPeriodEnd,
        updatedAt: new Date(),
      })
      .where(eq(subscriptions.userId, data.userId));
  } else {
    await db.insert(subscriptions).values({
      userId: data.userId,
      plan: data.plan,
      status: data.status,
      stripeSubscriptionId: data.stripeSubscriptionId,
      stripeCustomerId: data.stripeCustomerId,
      currentPeriodStart: data.currentPeriodStart,
      currentPeriodEnd: data.currentPeriodEnd,
    });
  }

  return true;
}

/**
 * API KEY OPERATIONS
 */
export async function createApiKey(userId: number, plan: "free" | "pro" | "enterprise" = "free") {
  const db = await getDb();
  if (!db) return null;

  const key = `sk_${Math.random().toString(36).substring(2, 15)}_${Date.now()}`;
  const requestsLimit = plan === "free" ? 100 : plan === "pro" ? 10000 : 999999;

  await db.insert(apiKeys).values({
    userId,
    key,
    plan,
    requestsLimit,
  });

  return key;
}

export async function getApiKeyByKey(key: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(apiKeys).where(eq(apiKeys.key, key)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function incrementApiKeyUsage(keyId: number) {
  const db = await getDb();
  if (!db) return false;

  await db
    .update(apiKeys)
    .set({
      requestsUsed: sql`${apiKeys.requestsUsed} + 1`,
      lastUsed: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(apiKeys.id, keyId));

  return true;
}

/**
 * METRIC OPERATIONS
 */
export async function recordMetric(
  workflowId: number,
  metricType: string,
  value: number,
  metadata?: Record<string, any>
) {
  const db = await getDb();
  if (!db) return false;

  await db.insert(metrics).values({
    workflowId,
    metricType,
    value: value.toString(),
    metadata,
  });

  return true;
}

export async function getMetricsByWorkflowId(workflowId: number, limit?: number) {
  const db = await getDb();
  if (!db) return [];

  const query = db
    .select()
    .from(metrics)
    .where(eq(metrics.workflowId, workflowId))
    .orderBy(desc(metrics.timestamp));

  if (limit) {
    return await query.limit(limit);
  }

  return await query;
}

/**
 * AFFILIATE COMMISSION OPERATIONS
 */
export async function createAffiliateCommission(data: {
  userId: number;
  affiliateProductId: string;
  affiliateProductName: string;
  commission: number;
  commissionRate: number;
  metadata?: Record<string, any>;
}) {
  const db = await getDb();
  if (!db) return null;

  await db.insert(affiliateCommissions).values({
    userId: data.userId,
    affiliateProductId: data.affiliateProductId,
    affiliateProductName: data.affiliateProductName,
    commission: data.commission.toString(),
    commissionRate: data.commissionRate.toString(),
    metadata: data.metadata,
  });

  return true;
}

export async function getAffiliateCommissionsByUserId(userId: number, limit?: number) {
  const db = await getDb();
  if (!db) return [];

  const query = db
    .select()
    .from(affiliateCommissions)
    .where(eq(affiliateCommissions.userId, userId))
    .orderBy(desc(affiliateCommissions.createdAt));

  if (limit) {
    return await query.limit(limit);
  }

  return await query;
}

/**
 * EVENT OPERATIONS
 */
export async function createEvent(data: {
  eventType: string;
  workflowId?: number;
  userId?: number;
  data: Record<string, any>;
  status?: "success" | "failure" | "pending";
  errorMessage?: string;
}) {
  const db = await getDb();
  if (!db) return false;

  await db.insert(events).values({
    eventType: data.eventType,
    workflowId: data.workflowId,
    userId: data.userId,
    data: data.data,
    status: data.status || "pending",
    errorMessage: data.errorMessage,
  });

  return true;
}

export async function getEventsByType(eventType: string, limit?: number) {
  const db = await getDb();
  if (!db) return [];

  const query = db
    .select()
    .from(events)
    .where(eq(events.eventType, eventType))
    .orderBy(desc(events.timestamp));

  if (limit) {
    return await query.limit(limit);
  }

  return await query;
}

/**
 * WEBHOOK EVENT OPERATIONS
 */
export async function createWebhookEvent(data: {
  source: "stripe" | "n8n" | "make";
  eventId: string;
  eventType: string;
  payload: Record<string, any>;
}) {
  const db = await getDb();
  if (!db) return false;

  await db.insert(webhookEvents).values({
    source: data.source,
    eventId: data.eventId,
    eventType: data.eventType,
    payload: data.payload,
  });

  return true;
}

export async function markWebhookEventAsProcessed(webhookEventId: number, error?: string) {
  const db = await getDb();
  if (!db) return false;

  await db
    .update(webhookEvents)
    .set({
      processed: true,
      processedAt: new Date(),
      error,
    })
    .where(eq(webhookEvents.id, webhookEventId));

  return true;
}

/**
 * PRODUCT OPERATIONS
 */
export async function getProducts() {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(products)
    .where(eq(products.isActive, true))
    .orderBy(desc(products.createdAt));
}

export async function getProductById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createProduct(data: {
  name: string;
  description?: string;
  price: number;
  currency?: string;
  category: string;
  stripeProductId?: string;
  stripePriceId?: string;
}) {
  const db = await getDb();
  if (!db) return null;

  const result = await db.insert(products).values({
    name: data.name,
    description: data.description,
    price: data.price.toString(),
    currency: data.currency || "USD",
    category: data.category,
    stripeProductId: data.stripeProductId,
    stripePriceId: data.stripePriceId,
  });

  return result;
}

export async function updateProductSales(productId: number, amount: number) {
  const db = await getDb();
  if (!db) return false;

  const product = await getProductById(productId);
  if (!product) return false;

  const newTotalSales = product.totalSales + 1;
  const newTotalRevenue = parseFloat(product.totalRevenue.toString()) + amount;

  await db
    .update(products)
    .set({
      totalSales: newTotalSales,
      totalRevenue: newTotalRevenue.toString(),
      updatedAt: new Date(),
    })
    .where(eq(products.id, productId));

  return true;
}

/**
 * DASHBOARD METRICS OPERATIONS
 */
export async function getDashboardMetrics(userId: number) {
  const db = await getDb();
  if (!db) return null;

  try {
    const userTransactions = await db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, userId))
      .limit(50);

    const totalEarnings = userTransactions
      .filter((t) => t.status === "completed")
      .reduce((sum, t) => sum + parseFloat(t.amount.toString()), 0);

    const completedCount = userTransactions.filter((t) => t.status === "completed").length;
    const successRate =
      userTransactions.length > 0 ? (completedCount / userTransactions.length) * 100 : 0;

    return {
      totalEarnings,
      totalWorkflows: 8,
      activeExecutions: 0,
      successRate,
      recentTransactions: userTransactions.slice(0, 10),
    };
  } catch (error) {
    console.error("[Database] Failed to get dashboard metrics:", error);
    return null;
  }
}

export async function getChartData(userId: number, days: number = 7) {
  const db = await getDb();
  if (!db) return [];

  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const txns = await db
      .select()
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          gte(transactions.createdAt, startDate)
        )
      );

    const chartData: Record<string, { earnings: number; executions: number }> = {};

    txns.forEach((t) => {
      const date = new Date(t.createdAt).toLocaleDateString("en-US", {
        month: "2-digit",
        day: "2-digit",
      });
      if (!chartData[date]) chartData[date] = { earnings: 0, executions: 0 };
      chartData[date].earnings += parseFloat(t.amount.toString());
      chartData[date].executions += 1;
    });

    return Object.entries(chartData)
      .map(([time, data]) => ({
        time,
        ...data,
      }))
      .sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());
  } catch (error) {
    console.error("[Database] Failed to get chart data:", error);
    return [];
  }
}

export async function getTransactionMetrics(userId: number, days: number = 30) {
  const db = await getDb();
  if (!db) return null;

  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const txns = await db
      .select()
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          gte(transactions.createdAt, startDate)
        )
      );

    const completed = txns.filter((t) => t.status === "completed");
    const totalRevenue = completed.reduce((sum, t) => sum + parseFloat(t.amount.toString()), 0);

    return {
      totalRevenue,
      totalTransactions: txns.length,
      completedTransactions: completed.length,
      failedTransactions: txns.filter((t) => t.status === "failed").length,
    };
  } catch (error) {
    console.error("[Database] Failed to get transaction metrics:", error);
    return null;
  }
}

export async function getAffiliateMetrics(userId: number, days: number = 30) {
  const db = await getDb();
  if (!db) return null;

  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const affiliates = await db
      .select()
      .from(affiliateCommissions)
      .where(
        and(
          eq(affiliateCommissions.userId, userId),
          gte(affiliateCommissions.createdAt, startDate)
        )
      );

    const totalEarnings = affiliates.reduce(
      (sum, a) => sum + parseFloat(a.commission.toString()),
      0
    );

    return {
      totalEarnings,
      totalClicks: 0,
      totalConversions: affiliates.length,
      conversionRate: 0,
      affiliateCount: affiliates.length,
    };
  } catch (error) {
    console.error("[Database] Failed to get affiliate metrics:", error);
    return null;
  }
}

/**
 * AMAZON TRACKING IDS OPERATIONS
 */
export async function createAmazonTrackingId(data: {
  userId: number;
  region: string;
  trackingId: string;
}) {
  const db = await getDb();
  if (!db) return null;

  try {
    await db.insert(amazonTrackingIds).values({
      userId: data.userId,
      region: data.region,
      trackingId: data.trackingId,
    });
    return true;
  } catch (error) {
    console.error("[Database] Failed to create Amazon tracking ID:", error);
    return null;
  }
}

export async function getAmazonTrackingIdsByRegion(userId: number, region: string) {
  const db = await getDb();
  if (!db) return [];

  try {
    return await db
      .select()
      .from(amazonTrackingIds)
      .where(
        and(
          eq(amazonTrackingIds.userId, userId),
          eq(amazonTrackingIds.region, region),
          eq(amazonTrackingIds.isActive, true)
        )
      )
      .orderBy(desc(amazonTrackingIds.performanceScore));
  } catch (error) {
    console.error("[Database] Failed to get Amazon tracking IDs:", error);
    return [];
  }
}

export async function getBestTrackingIdForRegion(userId: number, region: string) {
  const db = await getDb();
  if (!db) return null;

  try {
    const result = await db
      .select()
      .from(amazonTrackingIds)
      .where(
        and(
          eq(amazonTrackingIds.userId, userId),
          eq(amazonTrackingIds.region, region),
          eq(amazonTrackingIds.isActive, true)
        )
      )
      .orderBy(desc(amazonTrackingIds.performanceScore))
      .limit(1);

    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error("[Database] Failed to get best tracking ID:", error);
    return null;
  }
}

export async function updateTrackingIdPerformance(
  trackingIdId: number,
  clicks: number,
  conversions: number,
  earnings: number
) {
  const db = await getDb();
  if (!db) return false;

  try {
    const trackingId = await db
      .select()
      .from(amazonTrackingIds)
      .where(eq(amazonTrackingIds.id, trackingIdId))
      .limit(1);

    if (!trackingId.length) return false;

    const current = trackingId[0];
    const newClicks = (current.totalClicks || 0) + clicks;
    const newConversions = (current.totalConversions || 0) + conversions;
    const newEarnings =
      parseFloat((current.totalEarnings || "0").toString()) + earnings;

    // Calcular performance score (conversion rate * earnings)
    const conversionRate = newClicks > 0 ? newConversions / newClicks : 0;
    const performanceScore = conversionRate * newEarnings;

    await db
      .update(amazonTrackingIds)
      .set({
        totalClicks: newClicks,
        totalConversions: newConversions,
        totalEarnings: newEarnings.toString(),
        performanceScore: performanceScore.toString(),
        lastUsed: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(amazonTrackingIds.id, trackingIdId));

    return true;
  } catch (error) {
    console.error("[Database] Failed to update tracking ID performance:", error);
    return false;
  }
}

export async function getAllTrackingIdsForUser(userId: number) {
  const db = await getDb();
  if (!db) return [];

  try {
    return await db
      .select()
      .from(amazonTrackingIds)
      .where(eq(amazonTrackingIds.userId, userId))
      .orderBy(desc(amazonTrackingIds.performanceScore));
  } catch (error) {
    console.error("[Database] Failed to get all tracking IDs:", error);
    return [];
  }
}

export async function getTrackingIdMetrics(userId: number) {
  const db = await getDb();
  if (!db) return null;

  try {
    const trackingIds = await db
      .select()
      .from(amazonTrackingIds)
      .where(eq(amazonTrackingIds.userId, userId));

    const totalEarnings = trackingIds.reduce(
      (sum, t) => sum + parseFloat((t.totalEarnings || "0").toString()),
      0
    );
    const totalClicks = trackingIds.reduce((sum, t) => sum + (t.totalClicks || 0), 0);
    const totalConversions = trackingIds.reduce(
      (sum, t) => sum + (t.totalConversions || 0),
      0
    );
    const conversionRate = totalClicks > 0 ? (totalConversions / totalClicks) * 100 : 0;

    // Group by region
    const byRegion: Record<
      string,
      {
        trackingIds: number;
        earnings: number;
        clicks: number;
        conversions: number;
      }
    > = {};

    trackingIds.forEach((t) => {
      if (!byRegion[t.region]) {
        byRegion[t.region] = {
          trackingIds: 0,
          earnings: 0,
          clicks: 0,
          conversions: 0,
        };
      }
      byRegion[t.region].trackingIds += 1;
      byRegion[t.region].earnings += parseFloat((t.totalEarnings || "0").toString());
      byRegion[t.region].clicks += t.totalClicks || 0;
      byRegion[t.region].conversions += t.totalConversions || 0;
    });

    return {
      totalEarnings,
      totalClicks,
      totalConversions,
      conversionRate,
      byRegion,
      totalTrackingIds: trackingIds.length,
    };
  } catch (error) {
    console.error("[Database] Failed to get tracking ID metrics:", error);
    return null;
  }
}
