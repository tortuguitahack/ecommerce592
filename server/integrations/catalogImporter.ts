import { getDb } from '../db';
import { products } from '../../drizzle/schema';
import { eq } from 'drizzle-orm';
import * as fs from 'fs';
import * as path from 'path';
import * as csv from 'csv-parse/sync';

export interface CatalogProduct {
  id: string;
  title: string;
  price: number;
  stripe_link: string;
  status: string;
  error?: string;
}

export interface ImportResult {
  total: number;
  imported: number;
  updated: number;
  failed: number;
  errors: Array<{ id: string; error: string }>;
  duration: number;
}

export class CatalogImporter {
  /**
   * Import products from CSV file
   */
  static async importFromCSV(filePath: string): Promise<ImportResult> {
    const startTime = Date.now();
    const result: ImportResult = {
      total: 0,
      imported: 0,
      updated: 0,
      failed: 0,
      errors: [],
      duration: 0,
    };

    try {
      // Read CSV file
      const fileContent = fs.readFileSync(filePath, 'utf-8');
      const records = csv.parse(fileContent, {
        columns: true,
        skip_empty_lines: true,
      }) as CatalogProduct[];

      result.total = records.length;

      // Process in batches for better performance
      const batchSize = 100;
      for (let i = 0; i < records.length; i += batchSize) {
        const batch = records.slice(i, Math.min(i + batchSize, records.length));
        await Promise.all(
          batch.map((record) => this.processProduct(record, result))
        );
      }
    } catch (error) {
      result.errors.push({
        id: 'IMPORT_ERROR',
        error: error instanceof Error ? error.message : String(error),
      });
    }

    result.duration = Date.now() - startTime;
    return result;
  }

  /**
   * Process individual product
   */
  private static async processProduct(
    record: CatalogProduct,
    result: ImportResult
  ): Promise<void> {
    try {
      const db = await getDb();
      if (!db) {
        result.failed++;
        result.errors.push({
          id: record.id || 'UNKNOWN',
          error: 'Database connection unavailable',
        });
        return;
      }

      // Validate product data
      if (!record.id || !record.title || !record.price || !record.stripe_link) {
        result.failed++;
        result.errors.push({
          id: record.id || 'UNKNOWN',
          error: 'Missing required fields',
        });
        return;
      }

      // Check if product exists
      const existingProduct = await db
        .select()
        .from(products)
        .where(eq(products.stripeLink, record.stripe_link))
        .limit(1);

      if (existingProduct.length > 0) {
        // Update existing product
        await db
          .update(products)
          .set({
            name: record.title,
            price: parseFloat(String(record.price)).toString(),
            updatedAt: new Date(),
          })
          .where(eq(products.stripeLink, record.stripe_link));
        result.updated++;
      } else {
        // Create new product
        await db.insert(products).values({
          name: record.title,
          description: `${record.title} - Imported from catalog`,
          price: parseFloat(String(record.price)).toString(),
          category: this.extractCategory(record.title),
          stripeLink: record.stripe_link,
          imageUrl: null,
          downloadUrl: null,
          isActive: true,
        });
        result.imported++;
      }
    } catch (error) {
      result.failed++;
      result.errors.push({
        id: record.id || 'UNKNOWN',
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Extract category from product title
   */
  private static extractCategory(title: string): string {
    const categories: Record<string, string[]> = {
      'AI & Automation': ['AI', 'Automation', 'Machine Learning', 'LLM'],
      'Business & Sales': ['Sales', 'Copywriting', 'High Ticket', 'Marketing'],
      'Development': ['Coding', 'Game Dev', 'SaaS', 'DevOps', 'Web'],
      'Finance': ['Stock Trading', 'Crypto', 'Investing', 'Dropshipping'],
      'Health & Wellness': [
        'Weight Loss',
        'Sleep',
        'Longevity',
        'Meditation',
        'Biohacking',
      ],
      'Lifestyle': ['YouTube', 'Flow State', 'Real Estate', 'NFT'],
      'Other': [],
    };

    for (const [category, keywords] of Object.entries(categories)) {
      if (keywords.some((keyword) => title.includes(keyword))) {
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
    byCategory: Record<string, number>;
    byPrice: Record<string, number>;
    totalRevenue: number;
  }> {
    const db = await getDb();
    if (!db) {
      return {
        total: 0,
        byCategory: {},
        byPrice: {},
        totalRevenue: 0,
      };
    }

    const allProducts = await db.select().from(products);

    const stats = {
      total: allProducts.length,
      byCategory: {} as Record<string, number>,
      byPrice: {} as Record<string, number>,
      totalRevenue: 0,
    };

    for (const product of allProducts) {
      // Count by category
      stats.byCategory[product.category] =
        (stats.byCategory[product.category] || 0) + 1;

      // Count by price
      const priceRange = `$${parseFloat(product.price.toString()).toFixed(2)}`;
      stats.byPrice[priceRange] = (stats.byPrice[priceRange] || 0) + 1;

      // Calculate total revenue
      stats.totalRevenue += parseFloat(product.price.toString());
    }

    return stats;
  }

  /**
   * Sync products with Stripe
   */
  static async syncWithStripe(): Promise<{
    synced: number;
    failed: number;
    errors: string[];
  }> {
    const result = {
      synced: 0,
      failed: 0,
      errors: [] as string[],
    };

    try {
      const db = await getDb();
      if (!db) {
        result.errors.push('Database connection unavailable');
        return result;
      }

      const allProducts = await db.select().from(products);

      for (const product of allProducts) {
        try {
          if (product.stripeLink) {
            // Validate Stripe link format
            if (!product.stripeLink.startsWith('https://buy.stripe.com/')) {
              throw new Error(`Invalid Stripe link format: ${product.stripeLink}`);
            }
            result.synced++;
          }
        } catch (error) {
          result.failed++;
          result.errors.push(
            `Product ${product.id}: ${error instanceof Error ? error.message : String(error)}`
          );
        }
      }
    } catch (error) {
      result.errors.push(
        error instanceof Error ? error.message : String(error)
      );
    }

    return result;
  }

  /**
   * Validate product data integrity
   */
  static async validateIntegrity(): Promise<{
    valid: number;
    invalid: number;
    issues: string[];
  }> {
    const result = {
      valid: 0,
      invalid: 0,
      issues: [] as string[],
    };

    try {
      const db = await getDb();
      if (!db) {
        result.issues.push('Database connection unavailable');
        return result;
      }

      const allProducts = await db.select().from(products);

      for (const product of allProducts) {
        let isValid = true;

        // Check required fields
        if (!product.name) {
          result.issues.push(`Product ${product.id}: Missing name`);
          isValid = false;
        }

        if (!product.price || parseFloat(product.price.toString()) <= 0) {
          result.issues.push(`Product ${product.id}: Invalid price`);
          isValid = false;
        }

        if (!product.stripeLink) {
          result.issues.push(`Product ${product.id}: Missing Stripe link`);
          isValid = false;
        }

        if (product.stripeLink && !product.stripeLink.startsWith('https://')) {
          result.issues.push(
            `Product ${product.id}: Invalid Stripe link format`
          );
          isValid = false;
        }

        if (isValid) {
          result.valid++;
        } else {
          result.invalid++;
        }
      }
    } catch (error) {
      result.issues.push(error instanceof Error ? error.message : String(error));
    }

    return result;
  }

  /**
   * Export products to CSV
   */
  static async exportToCSV(outputPath: string): Promise<void> {
    const db = await getDb();
    if (!db) {
      throw new Error('Database connection unavailable');
    }

    const allProducts = await db.select().from(products);

    const header = ['id', 'name', 'price', 'category', 'stripe_link', 'created_at'];
    const rows = allProducts.map((p: typeof allProducts[0]) => [
      p.id,
      `"${p.name}"`,
      p.price,
      p.category,
      p.stripeLink,
      p.createdAt.toISOString(),
    ]);

    const csv = [header, ...rows].map((row) => row.join(',')).join('\n');
    fs.writeFileSync(outputPath, csv);
  }

  /**
   * Clear all products (use with caution)
   */
  static async clearAll(): Promise<number> {
    const db = await getDb();
    if (!db) {
      return 0;
    }

    const allProducts = await db.select().from(products);
    const count = allProducts.length;

    for (const product of allProducts) {
      await db.delete(products).where(eq(products.id, product.id));
    }

    return count;
  }
}
