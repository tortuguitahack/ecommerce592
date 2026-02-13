import { MultiPaymentImporter } from '../server/integrations/multiPaymentImporter.ts';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  try {
    const csvPath = '/home/ubuntu/upload/global_links_matrix.csv';

    console.log('🚀 Starting import of 1,800 products...');
    console.log(`📁 CSV Path: ${csvPath}`);

    const result = await MultiPaymentImporter.importFromCSV(csvPath);

    console.log('\n✅ Import Complete!');
    console.log(`📊 Statistics:`);
    console.log(`   Total Products: ${result.total}`);
    console.log(`   Imported: ${result.imported}`);
    console.log(`   Updated: ${result.updated}`);
    console.log(`   Failed: ${result.failed}`);
    console.log(`   Duration: ${(result.duration / 1000).toFixed(2)}s`);

    if (result.errors.length > 0) {
      console.log(`\n⚠️  Errors (${result.errors.length}):`);
      result.errors.slice(0, 10).forEach((error) => console.log(`   - ${error}`));
      if (result.errors.length > 10) {
        console.log(`   ... and ${result.errors.length - 10} more`);
      }
    }

    // Get statistics
    console.log('\n📈 Getting detailed statistics...');
    const stats = await MultiPaymentImporter.getStatistics();

    console.log(`\n📊 Import Statistics:`);
    console.log(`   Total Products: ${stats.total}`);
    console.log(`   Active Products: ${stats.activeProducts}`);

    console.log(`\n💳 Payment Gateway Coverage:`);
    console.log(`   Stripe: ${stats.byPaymentGateway.stripe} products`);
    console.log(`   Gumroad: ${stats.byPaymentGateway.gumroad} products`);
    console.log(`   Lemon Squeezy: ${stats.byPaymentGateway.lemon} products`);
    console.log(`   Whop: ${stats.byPaymentGateway.whop} products`);
    console.log(`   Ko-fi: ${stats.byPaymentGateway.kofi} products`);

    console.log(`\n📂 Products by Category:`);
    Object.entries(stats.byCategory)
      .sort(([, a], [, b]) => b - a)
      .forEach(([category, count]) => {
        console.log(`   ${category}: ${count} products`);
      });

    // Validate payment links
    console.log('\n🔍 Validating payment links...');
    const validation = await MultiPaymentImporter.validatePaymentLinks();

    console.log(`\n✅ Validation Results:`);
    console.log(`   Valid: ${validation.valid}`);
    console.log(`   Invalid: ${validation.invalid}`);

    if (validation.issues.length > 0) {
      console.log(`\n⚠️  Issues Found (${validation.issues.length}):`);
      validation.issues.slice(0, 10).forEach((issue) => console.log(`   - ${issue}`));
      if (validation.issues.length > 10) {
        console.log(`   ... and ${validation.issues.length - 10} more`);
      }
    }

    console.log('\n✨ Import process completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Import failed:', error);
    process.exit(1);
  }
}

main();
