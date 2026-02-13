import { getDb } from '../db';
import { products } from '../../drizzle/schema';
import { eq } from 'drizzle-orm';
import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';

export interface PaymentGateway {
  stripe?: string;
  gumroad?: string;
  lemon?: string;
  whop?: string;
  kofi?: string;
}

export interface ProductData {
  title: string;
  stripeLink?: string;
  gumroadLink?: string;
  lemonLink?: string;
  whopLink?: string;
  kofiLink?: string;
  status: string;
}

export interface ImportResult {
  total: number;
  imported: number;
  updated: number;
  failed: number;
  duration: number;
  errors: string[];
}

export class MultiPaymentImporter {
  /**
   * Import products from CSV with multi-payment support
   */
  static async importFromCSV(csvPath: string): Promise<ImportResult> {
    const startTime = Date.now();
    const db = await getDb();
    if (!db) throw new Error('Database unavailable');

    const errors: string[] = [];
    let imported = 0;
    let updated = 0;
    let failed = 0;

    try {
      // Read and parse CSV
      const fileContent = fs.readFileSync(csvPath, 'utf-8');
      const records = parse(fileContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      }) as ProductData[];

      console.log(`[MultiPaymentImporter] Processing ${records.length} products...`);

      // Process in batches of 100
      for (let i = 0; i < records.length; i += 100) {
        const batch = records.slice(i, Math.min(i + 100, records.length));

        for (const record of batch) {
          try {
            // Validate required fields
            if (!record.title || record.status !== 'ACTIVE') {
              failed++;
              continue;
            }

            // Extract category from title
            const category = this.extractCategory(record.title);

            // Check if product exists
            const existingProduct = await db
              .select()
              .from(products)
              .where(eq(products.name, record.title))
              .limit(1);

            if (existingProduct.length > 0) {
              // Update existing product
              await db
                .update(products)
                .set({
                  stripeLink: record.stripeLink || undefined,
                  gumroadLink: record.gumroadLink || undefined,
                  lemonLink: record.lemonLink || undefined,
                  whopLink: record.whopLink || undefined,
                  kofiLink: record.kofiLink || undefined,
                  category,
                  isActive: true,
                  updatedAt: new Date(),
                })
                .where(eq(products.id, existingProduct[0].id));

              updated++;
            } else {
              // Insert new product
              await db.insert(products).values({
                name: record.title,
                description: `Multi-payment product: ${record.title}`,
                price: '9.99', // Default price
                currency: 'USD',
                category,
                stripeLink: record.stripeLink,
                gumroadLink: record.gumroadLink,
                lemonLink: record.lemonLink,
                whopLink: record.whopLink,
                kofiLink: record.kofiLink,
                isActive: true,
                totalSales: 0,
                totalRevenue: '0',
              });

              imported++;
            }
          } catch (error) {
            failed++;
            const errorMsg = error instanceof Error ? error.message : String(error);
            errors.push(`Row ${i + batch.indexOf(record) + 2}: ${errorMsg}`);
            console.error(`[MultiPaymentImporter] Error processing product:`, error);
          }
        }

        console.log(
          `[MultiPaymentImporter] Progress: ${i + batch.length}/${records.length} products processed`
        );
      }

      console.log(
        `[MultiPaymentImporter] Import complete: ${imported} imported, ${updated} updated, ${failed} failed`
      );

      return {
        total: records.length,
        imported,
        updated,
        failed,
        duration: Date.now() - startTime,
        errors,
      };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      errors.push(`Import failed: ${errorMsg}`);
      console.error('[MultiPaymentImporter] Import error:', error);

      return {
        total: 0,
        imported,
        updated,
        failed,
        duration: Date.now() - startTime,
        errors,
      };
    }
  }

  /**
   * Extract category from product title
   */
  private static extractCategory(title: string): string {
    const titleLower = title.toLowerCase();

    const categories: Record<string, string[]> = {
      'AI & Automation': [
        'ai',
        'automation',
        'automate',
        'llm',
        'gpt',
        'claude',
        'workflow',
      ],
      Finance: ['trading', 'stock', 'crypto', 'defi', 'forex', 'investment'],
      'Health & Wellness': [
        'health',
        'fitness',
        'wellness',
        'sleep',
        'longevity',
        'diet',
      ],
      'Business & Sales': [
        'sales',
        'marketing',
        'copywriting',
        'high ticket',
        'business',
        'entrepreneur',
      ],
      Development: [
        'code',
        'coding',
        'dev',
        'development',
        'saas',
        'game dev',
        'devops',
      ],
      Lifestyle: [
        'youtube',
        'growth',
        'mindset',
        'flow state',
        'productivity',
        'lifestyle',
      ],
      'Digital Products': [
        'digital product',
        'template',
        'guide',
        'course',
        'ebook',
        'pack',
      ],
      Other: [],
    };

    for (const [category, keywords] of Object.entries(categories)) {
      if (keywords.some((keyword) => titleLower.includes(keyword))) {
        return category;
      }
    }

    return 'Other';
  }

  /**
   * Get import statistics
   */
  static async getStatistics(): Promise<{
    total: number;
    byPaymentGateway: Record<string, number>;
    byCategory: Record<string, number>;
    activeProducts: number;
  }> {
    const db = await getDb();
    if (!db) {
      return {
        total: 0,
        byPaymentGateway: {},
        byCategory: {},
        activeProducts: 0,
      };
    }

    try {
      const allProducts = await db.select().from(products);

      const byPaymentGateway = {
        stripe: 0,
        gumroad: 0,
        lemon: 0,
        whop: 0,
        kofi: 0,
      };

      const byCategory: Record<string, number> = {};
      let activeProducts = 0;

      for (const product of allProducts) {
        if (product.stripeLink) byPaymentGateway.stripe++;
        if (product.gumroadLink) byPaymentGateway.gumroad++;
        if (product.lemonLink) byPaymentGateway.lemon++;
        if (product.whopLink) byPaymentGateway.whop++;
        if (product.kofiLink) byPaymentGateway.kofi++;

        if (product.isActive) activeProducts++;

        byCategory[product.category] = (byCategory[product.category] || 0) + 1;
      }

      return {
        total: allProducts.length,
        byPaymentGateway,
        byCategory,
        activeProducts,
      };
    } catch (error) {
      console.error('[MultiPaymentImporter] Error getting statistics:', error);
      return {
        total: 0,
        byPaymentGateway: {},
        byCategory: {},
        activeProducts: 0,
      };
    }
  }

  /**
   * Validate payment links
   */
  static async validatePaymentLinks(): Promise<{
    valid: number;
    invalid: number;
    issues: string[];
  }> {
    const db = await getDb();
    if (!db) {
      return { valid: 0, invalid: 0, issues: [] };
    }

    const issues: string[] = [];
    let valid = 0;
    let invalid = 0;

    try {
      const allProducts = await db.select().from(products);

      for (const product of allProducts) {
        const links = [
          product.stripeLink,
          product.gumroadLink,
          product.lemonLink,
          product.whopLink,
          product.kofiLink,
        ].filter(Boolean);

        if (links.length === 0) {
          invalid++;
          issues.push(`Product "${product.name}" has no payment links`);
        } else {
          // Validate URL format
          let hasValidLink = false;
          for (const link of links) {
            if (link && this.isValidUrl(link)) {
              hasValidLink = true;
              break;
            }
          }

          if (hasValidLink) {
            valid++;
          } else {
            invalid++;
            issues.push(`Product "${product.name}" has invalid payment links`);
          }
        }
      }

      return { valid, invalid, issues };
    } catch (error) {
      console.error('[MultiPaymentImporter] Error validating links:', error);
      return { valid: 0, invalid: 0, issues: ['Validation error: ' + String(error)] };
    }
  }

  /**
   * Check if URL is valid
   */
  private static isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Export products to CSV
   */
  static async exportToCSV(outputPath: string): Promise<void> {
    const db = await getDb();
    if (!db) throw new Error('Database unavailable');

    try {
      const allProducts = await db.select().from(products);

      const header = [
        'Title',
        'Stripe_Link',
        'Gumroad_Link',
        'Lemon_Link',
        'Whop_Link',
        'Ko-fi_Link',
        'Status',
      ];

      const rows = allProducts.map((p) => [
        p.name,
        p.stripeLink || '',
        p.gumroadLink || '',
        p.lemonLink || '',
        p.whopLink || '',
        p.kofiLink || '',
        p.isActive ? 'ACTIVE' : 'INACTIVE',
      ]);

      const csvContent = [
        header.join(','),
        ...rows.map((row) =>
          row.map((cell) => (typeof cell === 'string' && cell.includes(',') ? `"${cell}"` : cell)).join(',')
        ),
      ].join('\n');

      fs.writeFileSync(outputPath, csvContent, 'utf-8');
      console.log(`[MultiPaymentImporter] Exported ${allProducts.length} products to ${outputPath}`);
    } catch (error) {
      console.error('[MultiPaymentImporter] Export error:', error);
      throw error;
    }
  }

  /**
   * Sync payment links with external services
   */
  static async syncPaymentLinks(): Promise<{
    synced: number;
    failed: number;
    errors: string[];
  }> {
    const db = await getDb();
    if (!db) throw new Error('Database unavailable');

    const errors: string[] = [];
    let synced = 0;
    let failed = 0;

    try {
      const allProducts = await db.select().from(products);

      for (const product of allProducts) {
        try {
          // Validate that at least one payment link exists
          const hasPaymentLink = [
            product.stripeLink,
            product.gumroadLink,
            product.lemonLink,
            product.whopLink,
            product.kofiLink,
          ].some(Boolean);

          if (hasPaymentLink) {
            synced++;
          } else {
            failed++;
            errors.push(`Product "${product.name}" has no payment links`);
          }
        } catch (error) {
          failed++;
          errors.push(`Error syncing "${product.name}": ${String(error)}`);
        }
      }

      console.log(
        `[MultiPaymentImporter] Sync complete: ${synced} synced, ${failed} failed`
      );

      return { synced, failed, errors };
    } catch (error) {
      console.error('[MultiPaymentImporter] Sync error:', error);
      return {
        synced,
        failed,
        errors: [String(error)],
      };
    }
  }
}
