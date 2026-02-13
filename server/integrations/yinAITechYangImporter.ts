import { getDb } from '../db';
import { yinAITechYangProducts, productFormats, productDistribution, productBilling, syncEvents, integrityChecks } from '../../drizzle/schema';
import { eq } from 'drizzle-orm';
import * as crypto from 'crypto';

export interface YinAITechYangProductData {
  uid: string;
  base_id: string;
  title: string;
  category: string;
  description: string;
  source_url: string;
  billing: {
    descriptor: string;
    unit_label: string;
    tax_code: string;
  };
  original_date: string;
  ecosystem: string;
  level: string;
  price: number;
  language: string;
  avatar_color: string;
  formats: Array<{
    type: string;
    duration?: string;
    pages?: number;
  }>;
  version: string;
  created_at: string;
  security: {
    integrity_hash: string;
    watchdog: boolean;
  };
  distribution: {
    web: boolean;
    mobile: boolean;
    offline: boolean;
    mirrored: boolean;
  };
}

export interface ImportResult {
  total: number;
  imported: number;
  updated: number;
  failed: number;
  duplicates: number;
  duration: number;
  errors: string[];
  integrityIssues: string[];
}

export class YinAITechYangImporter {
  /**
   * Import products from JSON data
   */
  static async importFromJSON(products: YinAITechYangProductData[]): Promise<ImportResult> {
    const startTime = Date.now();
    const db = await getDb();
    if (!db) throw new Error('Database unavailable');

    const errors: string[] = [];
    const integrityIssues: string[] = [];
    let imported = 0;
    let updated = 0;
    let failed = 0;
    let duplicates = 0;

    console.log(`[YinAITechYangImporter] Processing ${products.length} products...`);

    // Track processed UIDs to detect duplicates
    const processedUids = new Set<string>();

    for (let i = 0; i < products.length; i++) {
      const product = products[i];

      try {
        // Validate required fields
        if (!product.uid || !product.base_id || !product.title) {
          failed++;
          errors.push(`Row ${i + 1}: Missing required fields (uid, base_id, title)`);
          continue;
        }

        // Check for duplicates
        if (processedUids.has(product.uid)) {
          duplicates++;
          continue;
        }
        processedUids.add(product.uid);

        // Verify integrity hash
        const calculatedHash = this.calculateIntegrityHash(product);
        if (calculatedHash !== product.security.integrity_hash) {
          integrityIssues.push(
            `Product "${product.title}" (${product.uid}): Integrity hash mismatch`
          );
        }

        // Check if product exists
        const existingProduct = await db
          .select()
          .from(yinAITechYangProducts)
          .where(eq(yinAITechYangProducts.uid, product.uid))
          .limit(1);

        if (existingProduct.length > 0) {
          // Update existing product
          const productId = existingProduct[0].id;

          await db
            .update(yinAITechYangProducts)
            .set({
              title: product.title,
              category: product.category,
              description: product.description,
              level: product.level,
              price: product.price.toString(),
              language: product.language,
              avatarColor: product.avatar_color,
              version: product.version,
              integrityHash: product.security.integrity_hash,
              watchdog: product.security.watchdog,
              updatedAt: new Date(),
            })
            .where(eq(yinAITechYangProducts.id, productId));

          // Update related tables
          await this.updateProductRelations(db, productId, product);

          // Record sync event
          await db.insert(syncEvents).values({
            productId,
            eventType: 'update',
            status: 'success',
            source: 'json_import',
            details: { version: product.version },
            duration: 0,
          });

          updated++;
        } else {
          // Insert new product
          const result = await db.insert(yinAITechYangProducts).values({
            uid: product.uid,
            baseId: product.base_id,
            title: product.title,
            category: product.category,
            description: product.description,
            ecosystem: product.ecosystem,
            level: product.level,
            price: product.price.toString(),
            language: product.language,
            avatarColor: product.avatar_color,
            version: product.version,
            sourceUrl: product.source_url,
            integrityHash: product.security.integrity_hash,
            watchdog: product.security.watchdog,
            originalDate: new Date(product.original_date),
          });

          const productId = (result as any).insertId;

          // Insert related data
          await this.insertProductRelations(db, productId, product);

          // Record sync event
          await db.insert(syncEvents).values({
            productId,
            eventType: 'import',
            status: 'success',
            source: 'json_import',
            details: { version: product.version },
            duration: 0,
          });

          imported++;
        }

        // Progress indicator
        if ((i + 1) % 500 === 0) {
          console.log(`[YinAITechYangImporter] Progress: ${i + 1}/${products.length} products processed`);
        }
      } catch (error) {
        failed++;
        const errorMsg = error instanceof Error ? error.message : String(error);
        errors.push(`Row ${i + 1}: ${errorMsg}`);
        console.error(`[YinAITechYangImporter] Error processing product:`, error);
      }
    }

    console.log(
      `[YinAITechYangImporter] Import complete: ${imported} imported, ${updated} updated, ${failed} failed, ${duplicates} duplicates`
    );

    return {
      total: products.length,
      imported,
      updated,
      failed,
      duplicates,
      duration: Date.now() - startTime,
      errors,
      integrityIssues,
    };
  }

  /**
   * Insert product relations (formats, distribution, billing)
   */
  private static async insertProductRelations(db: any, productId: number, product: YinAITechYangProductData) {
    try {
      // Insert formats
      if (product.formats && product.formats.length > 0) {
        for (const format of product.formats) {
          await db.insert(productFormats).values({
            productId,
            type: format.type,
            duration: format.duration,
            pages: format.pages,
          });
        }
      }

      // Insert distribution
      await db.insert(productDistribution).values({
        productId,
        web: product.distribution.web,
        mobile: product.distribution.mobile,
        offline: product.distribution.offline,
        mirrored: product.distribution.mirrored,
      });

      // Insert billing
      await db.insert(productBilling).values({
        productId,
        descriptor: product.billing.descriptor,
        unitLabel: product.billing.unit_label,
        taxCode: product.billing.tax_code,
      });
    } catch (error) {
      console.error('[YinAITechYangImporter] Error inserting relations:', error);
    }
  }

  /**
   * Update product relations
   */
  private static async updateProductRelations(db: any, productId: number, product: YinAITechYangProductData) {
    try {
      // Update formats (delete and recreate)
      await db.delete(productFormats).where(eq(productFormats.productId, productId));
      if (product.formats && product.formats.length > 0) {
        for (const format of product.formats) {
          await db.insert(productFormats).values({
            productId,
            type: format.type,
            duration: format.duration,
            pages: format.pages,
          });
        }
      }

      // Update distribution
      const existingDist = await db
        .select()
        .from(productDistribution)
        .where(eq(productDistribution.productId, productId))
        .limit(1);

      if (existingDist.length > 0) {
        await db
          .update(productDistribution)
          .set({
            web: product.distribution.web,
            mobile: product.distribution.mobile,
            offline: product.distribution.offline,
            mirrored: product.distribution.mirrored,
          })
          .where(eq(productDistribution.productId, productId));
      } else {
        await db.insert(productDistribution).values({
          productId,
          web: product.distribution.web,
          mobile: product.distribution.mobile,
          offline: product.distribution.offline,
          mirrored: product.distribution.mirrored,
        });
      }

      // Update billing
      const existingBilling = await db
        .select()
        .from(productBilling)
        .where(eq(productBilling.productId, productId))
        .limit(1);

      if (existingBilling.length > 0) {
        await db
          .update(productBilling)
          .set({
            descriptor: product.billing.descriptor,
            unitLabel: product.billing.unit_label,
            taxCode: product.billing.tax_code,
          })
          .where(eq(productBilling.productId, productId));
      } else {
        await db.insert(productBilling).values({
          productId,
          descriptor: product.billing.descriptor,
          unitLabel: product.billing.unit_label,
          taxCode: product.billing.tax_code,
        });
      }
    } catch (error) {
      console.error('[YinAITechYangImporter] Error updating relations:', error);
    }
  }

  /**
   * Calculate integrity hash for a product
   */
  private static calculateIntegrityHash(product: YinAITechYangProductData): string {
    const data = JSON.stringify({
      uid: product.uid,
      title: product.title,
      category: product.category,
      price: product.price,
      version: product.version,
    });

    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * Get import statistics
   */
  static async getStatistics(): Promise<{
    total: number;
    byCategory: Record<string, number>;
    byLevel: Record<string, number>;
    byLanguage: Record<string, number>;
    priceRange: Record<string, number>;
    formatDistribution: Record<string, number>;
  }> {
    const db = await getDb();
    if (!db) {
      return {
        total: 0,
        byCategory: {},
        byLevel: {},
        byLanguage: {},
        priceRange: {},
        formatDistribution: {},
      };
    }

    try {
      const allProducts = await db.select().from(yinAITechYangProducts);
      const allFormats = await db.select().from(productFormats);

      const byCategory: Record<string, number> = {};
      const byLevel: Record<string, number> = {};
      const byLanguage: Record<string, number> = {};
      const priceRange: Record<string, number> = {
        '$0-10': 0,
        '$10-50': 0,
        '$50-100': 0,
        '$100+': 0,
      };
      const formatDistribution: Record<string, number> = {};

      for (const product of allProducts) {
        const cat = product.category;
        byCategory[cat] = (byCategory[cat] || 0) + 1;

        const level = product.level;
        byLevel[level] = (byLevel[level] || 0) + 1;

        const lang = product.language;
        byLanguage[lang] = (byLanguage[lang] || 0) + 1;

        const price = parseFloat(product.price as any);
        if (price < 10) priceRange['$0-10']++;
        else if (price < 50) priceRange['$10-50']++;
        else if (price < 100) priceRange['$50-100']++;
        else priceRange['$100+']++;
      }

      for (const format of allFormats) {
        const type = format.type;
        formatDistribution[type] = (formatDistribution[type] || 0) + 1;
      }

      return {
        total: allProducts.length,
        byCategory,
        byLevel,
        byLanguage,
        priceRange,
        formatDistribution,
      };
    } catch (error) {
      console.error('[YinAITechYangImporter] Error getting statistics:', error);
      return {
        total: 0,
        byCategory: {},
        byLevel: {},
        byLanguage: {},
        priceRange: {},
        formatDistribution: {},
      };
    }
  }

  /**
   * Validate all products for integrity
   */
  static async validateAllProducts(): Promise<{
    valid: number;
    corrupted: number;
    modified: number;
    issues: string[];
  }> {
    const db = await getDb();
    if (!db) {
      return { valid: 0, corrupted: 0, modified: 0, issues: [] };
    }

    const issues: string[] = [];
    let valid = 0;
    let corrupted = 0;
    let modified = 0;

    try {
      const allProducts = await db.select().from(yinAITechYangProducts);

      for (const product of allProducts) {
        try {
          // Check if watchdog is enabled
          if (!product.watchdog) {
            issues.push(`Product "${product.title}" (${product.uid}): Watchdog disabled`);
            modified++;
            continue;
          }

          // Verify hash format
          if (!/^[a-f0-9]{64}$/.test(product.integrityHash)) {
            corrupted++;
            issues.push(
              `Product "${product.title}" (${product.uid}): Invalid hash format`
            );
          } else {
            valid++;
          }
        } catch (error) {
          corrupted++;
          issues.push(`Product "${product.title}": Validation error`);
        }
      }

      return { valid, corrupted, modified, issues };
    } catch (error) {
      console.error('[YinAITechYangImporter] Error validating products:', error);
      return { valid: 0, corrupted: 0, modified: 0, issues: [String(error)] };
    }
  }
}
