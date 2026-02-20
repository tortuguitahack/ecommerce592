import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  boolean,
  json,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }).unique(),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Workflows tracking table
 * Stores metadata about each workflow execution
 */
export const workflows = mysqlTable("workflows", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull().unique(),
  type: mysqlEnum("type", [
    "amazon_influencer",
    "stock_ai",
    "notion_gumroad",
    "redbubble_bulk",
    "nft_base",
    "audio_loop",
    "newsletter",
    "defi_matic",
    "affiliate_marketing",
    "api_monetized",
    "membership_premium",
  ]).notNull(),
  status: mysqlEnum("status", ["idle", "running", "completed", "failed"]).default("idle").notNull(),
  description: text("description"),
  lastRun: timestamp("lastRun"),
  nextRun: timestamp("nextRun"),
  totalEarnings: decimal("totalEarnings", { precision: 12, scale: 2 }).default("0").notNull(),
  executionCount: int("executionCount").default(0).notNull(),
  errorCount: int("errorCount").default(0).notNull(),
  averageExecutionTime: int("averageExecutionTime").default(0), // milliseconds
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Workflow = typeof workflows.$inferSelect;
export type InsertWorkflow = typeof workflows.$inferInsert;

/**
 * Transactions table
 * Records all payments and transactions
 */
export const transactions = mysqlTable("transactions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  workflowId: int("workflowId"),
  productId: varchar("productId", { length: 255 }),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }).default("USD").notNull(),
  status: mysqlEnum("status", ["pending", "completed", "failed", "refunded"]).default("pending").notNull(),
  stripePaymentIntentId: varchar("stripePaymentIntentId", { length: 255 }).unique(),
  stripeInvoiceId: varchar("stripeInvoiceId", { length: 255 }),
  description: text("description"),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = typeof transactions.$inferInsert;

/**
 * Subscriptions table
 * Manages user subscriptions (Premium, API, Membership)
 */
export const subscriptions = mysqlTable("subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  plan: mysqlEnum("plan", [
    "free",
    "pro",
    "enterprise",
    "basic_membership",
    "pro_membership",
    "elite_membership",
  ]).default("free").notNull(),
  status: mysqlEnum("status", ["active", "canceled", "past_due", "unpaid"]).default("active").notNull(),
  stripeSubscriptionId: varchar("stripeSubscriptionId", { length: 255 }).unique(),
  stripeCustomerId: varchar("stripeCustomerId", { length: 255 }).unique(),
  currentPeriodStart: timestamp("currentPeriodStart"),
  currentPeriodEnd: timestamp("currentPeriodEnd"),
  canceledAt: timestamp("canceledAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Subscription = typeof subscriptions.$inferSelect;
export type InsertSubscription = typeof subscriptions.$inferInsert;

/**
 * API Keys table
 * Manages API keys for monetized API access
 */
export const apiKeys = mysqlTable("apiKeys", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  key: varchar("key", { length: 255 }).notNull().unique(),
  plan: mysqlEnum("plan", ["free", "pro", "enterprise"]).default("free").notNull(),
  requestsUsed: int("requestsUsed").default(0).notNull(),
  requestsLimit: int("requestsLimit").default(100).notNull(),
  lastUsed: timestamp("lastUsed"),
  isActive: boolean("isActive").default(true).notNull(),
  expiresAt: timestamp("expiresAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ApiKey = typeof apiKeys.$inferSelect;
export type InsertApiKey = typeof apiKeys.$inferInsert;

/**
 * Metrics table
 * Stores workflow execution metrics for analytics
 */
export const metrics = mysqlTable("metrics", {
  id: int("id").autoincrement().primaryKey(),
  workflowId: int("workflowId").notNull(),
  metricType: varchar("metricType", { length: 100 }).notNull(), // "execution_time", "earnings", "errors", etc.
  value: decimal("value", { precision: 12, scale: 2 }).notNull(),
  metadata: json("metadata"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export type Metric = typeof metrics.$inferSelect;
export type InsertMetric = typeof metrics.$inferInsert;

/**
 * Affiliate Commissions table
 * Tracks affiliate marketing commissions
 */
export const affiliateCommissions = mysqlTable("affiliateCommissions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  affiliateProductId: varchar("affiliateProductId", { length: 255 }).notNull(),
  affiliateProductName: varchar("affiliateProductName", { length: 255 }).notNull(),
  commission: decimal("commission", { precision: 12, scale: 2 }).notNull(),
  commissionRate: decimal("commissionRate", { precision: 5, scale: 2 }).notNull(), // percentage
  status: mysqlEnum("status", ["pending", "approved", "paid", "rejected"]).default("pending").notNull(),
  stripePayoutId: varchar("stripePayoutId", { length: 255 }),
  clickCount: int("clickCount").default(0).notNull(),
  conversionCount: int("conversionCount").default(0).notNull(),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  paidAt: timestamp("paidAt"),
});

export type AffiliateCommission = typeof affiliateCommissions.$inferSelect;
export type InsertAffiliateCommission = typeof affiliateCommissions.$inferInsert;

/**
 * Events table
 * Audit log for all system events (webhooks, executions, errors)
 */
export const events = mysqlTable("events", {
  id: int("id").autoincrement().primaryKey(),
  eventType: varchar("eventType", { length: 100 }).notNull(), // "workflow:started", "payment:received", etc.
  workflowId: int("workflowId"),
  userId: int("userId"),
  data: json("data").notNull(),
  status: mysqlEnum("status", ["success", "failure", "pending"]).default("pending").notNull(),
  errorMessage: text("errorMessage"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export type Event = typeof events.$inferSelect;
export type InsertEvent = typeof events.$inferInsert;

/**
 * Products table
 * Digital products sold through the store
 */
export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  price: decimal("price", { precision: 12, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }).default("USD").notNull(),
  category: varchar("category", { length: 100 }).notNull(),
  stripeProductId: varchar("stripeProductId", { length: 255 }).unique(),
  stripePriceId: varchar("stripePriceId", { length: 255 }).unique(),
  stripeLink: varchar("stripeLink", { length: 500 }),
  gumroadLink: varchar("gumroadLink", { length: 500 }),
  lemonLink: varchar("lemonLink", { length: 500 }),
  whopLink: varchar("whopLink", { length: 500 }),
  kofiLink: varchar("kofiLink", { length: 500 }),
  imageUrl: text("imageUrl"),
  downloadUrl: text("downloadUrl"),
  isActive: boolean("isActive").default(true).notNull(),
  totalSales: int("totalSales").default(0).notNull(),
  totalRevenue: decimal("totalRevenue", { precision: 12, scale: 2 }).default("0").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;

/**
 * Webhook Events table
 * Stores incoming webhook events for debugging and replay
 */
export const webhookEvents = mysqlTable("webhookEvents", {
  id: int("id").autoincrement().primaryKey(),
  source: varchar("source", { length: 50 }).notNull(), // "stripe", "n8n", "make"
  eventId: varchar("eventId", { length: 255 }).notNull().unique(),
  eventType: varchar("eventType", { length: 100 }).notNull(),
  payload: json("payload").notNull(),
  processed: boolean("processed").default(false).notNull(),
  processedAt: timestamp("processedAt"),
  error: text("error"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type WebhookEvent = typeof webhookEvents.$inferSelect;
export type InsertWebhookEvent = typeof webhookEvents.$inferInsert;

/**
 * Amazon Affiliate Tracking IDs
 * Almacena los Tracking IDs de Amazon por region y usuario
 */
export const amazonTrackingIds = mysqlTable("amazonTrackingIds", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  region: varchar("region", { length: 50 }).notNull(), // US, UK, DE, FR, ES, IT, CA, AU, NL, PL, SE
  trackingId: varchar("trackingId", { length: 100 }).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  performanceScore: decimal("performanceScore", { precision: 5, scale: 2 }).default("0.00"),
  totalClicks: int("totalClicks").default(0),
  totalConversions: int("totalConversions").default(0),
  totalEarnings: decimal("totalEarnings", { precision: 12, scale: 2 }).default("0.00"),
  lastUsed: timestamp("lastUsed"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AmazonTrackingId = typeof amazonTrackingIds.$inferSelect;
export type InsertAmazonTrackingId = typeof amazonTrackingIds.$inferInsert;

/**
 * Alerts table
 * Almacena alertas del sistema para monitoreo
 */
export const alerts = mysqlTable("alerts", {
  id: int("id").autoincrement().primaryKey(),
  type: varchar("type", { length: 100 }).notNull(), // "workflow_failure", "revenue_drop", "low_tracking_performance"
  severity: mysqlEnum("severity", ["low", "medium", "high", "critical"]).default("medium").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  workflowId: varchar("workflowId", { length: 255 }),
  metadata: json("metadata"),
  read: boolean("read").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = typeof alerts.$inferInsert;



/**
 * Cart items table
 * Almacena items en el carrito de compras
 */
export const cartItems = mysqlTable("cartItems", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  productId: int("productId").notNull(),
  quantity: int("quantity").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CartItem = typeof cartItems.$inferSelect;
export type InsertCartItem = typeof cartItems.$inferInsert;

/**
 * Orders table
 * Almacena todas las órdenes de compra
 */
export const orders = mysqlTable("orders", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  stripeOrderId: varchar("stripeOrderId", { length: 255 }).unique(),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }).default("USD").notNull(),
  status: mysqlEnum("status", ["pending", "completed", "failed", "refunded"]).default("pending").notNull(),
  paymentMethod: varchar("paymentMethod", { length: 50 }), // "stripe", "qr", "link", "crypto"
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Order = typeof orders.$inferSelect;
export type InsertOrder = typeof orders.$inferInsert;

/**
 * Order items table
 * Almacena items individuales de cada orden
 */
export const orderItems = mysqlTable("orderItems", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("orderId").notNull(),
  productId: int("productId").notNull(),
  quantity: int("quantity").default(1).notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = typeof orderItems.$inferInsert;

/**
 * YinAITechYang Products table
 * Specialized table for YinAITechYang ecosystem with advanced features
 */
export const yinAITechYangProducts = mysqlTable("yinAITechYangProducts", {
  id: int("id").autoincrement().primaryKey(),
  uid: varchar("uid", { length: 36 }).notNull().unique(), // UUID
  baseId: varchar("baseId", { length: 255 }).notNull().unique(), // Stripe product ID
  title: varchar("title", { length: 500 }).notNull(),
  category: varchar("category", { length: 100 }).notNull(), // service, product, workflow, template
  description: text("description"),
  ecosystem: varchar("ecosystem", { length: 100 }).default("YinAITechYang").notNull(),
  level: varchar("level", { length: 50 }).notNull(), // starter, ready, advanced, expert
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  language: varchar("language", { length: 10 }).default("en").notNull(), // es, en
  avatarColor: varchar("avatarColor", { length: 50 }),
  version: varchar("version", { length: 50 }).notNull(), // v2026.0, v2026.1
  sourceUrl: text("sourceUrl"),
  integrityHash: varchar("integrityHash", { length: 255 }).notNull(), // SHA256 hash
  watchdog: boolean("watchdog").default(true).notNull(),
  originalDate: timestamp("originalDate"),
  // Exponential Multiplier fields
  purchaseCount: int("purchaseCount").default(0).notNull(),
  multiplier: decimal("multiplier", { precision: 10, scale: 4 }).default("1.0000").notNull(),
  visibilityBoost: decimal("visibilityBoost", { precision: 10, scale: 2 }).default("0").notNull(),
  lastPurchaseDate: timestamp("lastPurchaseDate"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type YinAITechYangProduct = typeof yinAITechYangProducts.$inferSelect;
export type InsertYinAITechYangProduct = typeof yinAITechYangProducts.$inferInsert;

/**
 * Product Formats table
 * Stores available formats for each YinAITechYang product
 */
export const productFormats = mysqlTable("productFormats", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(),
  type: varchar("type", { length: 50 }).notNull(), // audio, video, ebook, pdf, code
  duration: varchar("duration", { length: 50 }), // 15min, 1h, etc.
  pages: int("pages"), // for ebooks
  fileSize: varchar("fileSize", { length: 50 }), // 100MB, 1GB, etc.
  url: text("url"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ProductFormat = typeof productFormats.$inferSelect;
export type InsertProductFormat = typeof productFormats.$inferInsert;

/**
 * Product Distribution table
 * Tracks distribution channels for each product
 */
export const productDistribution = mysqlTable("productDistribution", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(),
  web: boolean("web").default(true).notNull(),
  mobile: boolean("mobile").default(true).notNull(),
  offline: boolean("offline").default(false).notNull(),
  mirrored: boolean("mirrored").default(false).notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ProductDistribution = typeof productDistribution.$inferSelect;
export type InsertProductDistribution = typeof productDistribution.$inferInsert;

/**
 * Product Billing table
 * Stores billing information for products
 */
export const productBilling = mysqlTable("productBilling", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(),
  descriptor: varchar("descriptor", { length: 255 }),
  unitLabel: varchar("unitLabel", { length: 100 }),
  taxCode: varchar("taxCode", { length: 50 }),
  currency: varchar("currency", { length: 3 }).default("USD").notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ProductBilling = typeof productBilling.$inferSelect;
export type InsertProductBilling = typeof productBilling.$inferInsert;

/**
 * Sync Events table
 * Tracks synchronization events for YinAITechYang products
 */
export const syncEvents = mysqlTable("syncEvents", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(),
  eventType: varchar("eventType", { length: 100 }).notNull(), // import, update, delete, validate
  status: mysqlEnum("status", ["pending", "success", "failed", "partial"]).default("pending").notNull(),
  source: varchar("source", { length: 100 }).notNull(), // json_import, api, webhook
  details: json("details"),
  error: text("error"),
  duration: int("duration"), // milliseconds
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type SyncEvent = typeof syncEvents.$inferSelect;
export type InsertSyncEvent = typeof syncEvents.$inferInsert;

/**
 * Integrity Checks table
 * Monitors data integrity and security
 */
export const integrityChecks = mysqlTable("integrityChecks", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(),
  hashBefore: varchar("hashBefore", { length: 255 }).notNull(),
  hashAfter: varchar("hashAfter", { length: 255 }).notNull(),
  status: mysqlEnum("status", ["valid", "modified", "corrupted"]).default("valid").notNull(),
  checkType: varchar("checkType", { length: 100 }).notNull(), // import, update, sync
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type IntegrityCheck = typeof integrityChecks.$inferSelect;
export type InsertIntegrityCheck = typeof integrityChecks.$inferInsert;

/**
 * Downloads table
 * Almacena descargas autorizadas post-pago
 */
export const downloads = mysqlTable("downloads", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  orderId: int("orderId").notNull(),
  productId: int("productId").notNull(),
  downloadUrl: varchar("downloadUrl", { length: 500 }).notNull(),
  downloadCount: int("downloadCount").default(0).notNull(),
  maxDownloads: int("maxDownloads").default(10).notNull(),
  expiresAt: timestamp("expiresAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Download = typeof downloads.$inferSelect;
export type InsertDownload = typeof downloads.$inferInsert;

/**
 * Payments table
 * Almacena información de pagos
 */
export const payments = mysqlTable("payments", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("orderId").notNull(),
  stripePaymentId: varchar("stripePaymentId", { length: 255 }).unique(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }).default("USD").notNull(),
  method: varchar("method", { length: 50 }).notNull(), // "card", "qr", "link", "crypto"
  status: mysqlEnum("status", ["pending", "succeeded", "failed"]).default("pending").notNull(),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Payment = typeof payments.$inferSelect;
export type InsertPayment = typeof payments.$inferInsert;

/**
 * Coupons table
 * Almacena códigos de descuento
 */
export const coupons = mysqlTable("coupons", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 50 }).unique().notNull(),
  discount: decimal("discount", { precision: 5, scale: 2 }).notNull(),
  discountType: mysqlEnum("discountType", ["percentage", "fixed"]).default("percentage").notNull(),
  maxUses: int("maxUses"),
  usedCount: int("usedCount").default(0).notNull(),
  expiresAt: timestamp("expiresAt"),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Coupon = typeof coupons.$inferSelect;
export type InsertCoupon = typeof coupons.$inferInsert;

/**
 * Reviews table
 * Almacena reseñas de productos
 */
export const reviews = mysqlTable("reviews", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(),
  userId: int("userId").notNull(),
  rating: int("rating").notNull(), // 1-5
  comment: text("comment"),
  helpful: int("helpful").default(0).notNull(),
  verified: boolean("verified").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Review = typeof reviews.$inferSelect;
export type InsertReview = typeof reviews.$inferInsert;
