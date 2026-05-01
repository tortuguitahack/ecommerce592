/**
 * PROCESAMIENTO E IMPORTACIÓN DE PRODUCTOS CSV
 * Procesa archivo CSV y sincroniza con BD
 */

import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

interface Product {
  id: string;
  title: string;
  specialty: string;
  price: number;
  image_url: string;
  last_updated: string;
  is_active: boolean;
  description?: string;
  ecosystem?: string;
  version?: string;
  uid?: string;
  baseId?: string;
  category?: string;
  language?: string;
  avatarColor?: string;
  integrityHash?: string;
  watchdog?: boolean;
  purchaseCount?: number;
  multiplier?: number;
  level?: string;
}

class CSVProductProcessor {
  private products: Product[] = [];
  private stats = {
    total: 0,
    processed: 0,
    errors: 0,
    duplicates: 0,
  };

  /**
   * Parsear archivo CSV
   */
  parseCSV(filePath: string): Product[] {
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split('\n').filter((line) => line.trim());

    if (lines.length < 2) {
      throw new Error('CSV vacío o inválido');
    }

    const headers = lines[0].split(',').map((h) => h.trim());
    const products: Product[] = [];

    for (let i = 1; i < lines.length; i++) {
      try {
        const values = this.parseCSVLine(lines[i]);
        if (values.length !== headers.length) continue;

        const product: Product = {};
        for (let j = 0; j < headers.length; j++) {
          product[headers[j] as keyof Product] = values[j];
        }

        products.push(product);
        this.stats.processed++;
      } catch (err) {
        this.stats.errors++;
        console.error(`Error en línea ${i}: ${err}`);
      }
    }

    this.stats.total = products.length;
    return products;
  }

  /**
   * Parsear línea CSV respetando comillas
   */
  private parseCSVLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let insideQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      const nextChar = line[i + 1];

      if (char === '"') {
        if (insideQuotes && nextChar === '"') {
          current += '"';
          i++;
        } else {
          insideQuotes = !insideQuotes;
        }
      } else if (char === ',' && !insideQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }

    result.push(current.trim());
    return result;
  }

  /**
   * Enriquecer productos con datos adicionales
   */
  enrichProducts(products: Product[]): Product[] {
    const levels = ['starter', 'ready', 'superpremium'];
    const languages = ['ES', 'EN', 'DE', 'FR', 'PT'];
    const colors = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6'];

    return products.map((product, index) => {
      const enriched: Product = {
        ...product,
        uid: product.id || `PROD_${String(index + 1).padStart(6, '0')}`,
        baseId: product.id || `BASE_${String(index + 1).padStart(6, '0')}`,
        category: product.specialty || 'General',
        language: languages[index % languages.length],
        avatarColor: colors[index % colors.length],
        level: levels[index % levels.length],
        ecosystem: product.ecosystem || 'YinAITechYang',
        version: product.version || '2.0',
        price: parseFloat(String(product.price)) || 9.99,
        purchaseCount: 0,
        multiplier: 1.0,
        watchdog: product.is_active !== false,
      };

      // Generar hash de integridad
      enriched.integrityHash = this.generateIntegrityHash(enriched);

      return enriched;
    });
  }

  /**
   * Generar hash de integridad
   */
  private generateIntegrityHash(product: Product): string {
    const data = `${product.uid}|${product.title}|${product.price}|${product.category}`;
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * Generar SQL de inserción
   */
  generateInsertSQL(products: Product[]): string {
    let sql = `INSERT INTO yinAITechYangProducts (
  uid, baseId, title, category, description, ecosystem, level,
  price, language, avatarColor, version, integrityHash, watchdog,
  createdAt, updatedAt
) VALUES\n`;

    const values = products.map((p, idx) => {
      const desc = (p.description || p.title).replace(/'/g, "''");
      return `('${p.uid}', '${p.baseId}', '${p.title.replace(/'/g, "''")}', '${p.category}', '${desc}', '${p.ecosystem}', '${p.level}', ${p.price}, '${p.language}', '${p.avatarColor}', '${p.version}', '${p.integrityHash}', ${p.watchdog ? 1 : 0}, NOW(), NOW())`;
    });

    sql += values.join(',\n');
    sql += `\nON DUPLICATE KEY UPDATE
  title = VALUES(title),
  price = VALUES(price),
  updatedAt = NOW();`;

    return sql;
  }

  /**
   * Generar JSON de productos
   */
  generateJSON(products: Product[]): string {
    return JSON.stringify(
      {
        products: products.map((p) => ({
          id: p.uid,
          title: p.title,
          category: p.category,
          price: p.price,
          level: p.level,
          language: p.language,
          ecosystem: p.ecosystem,
          image: p.image_url,
          active: p.watchdog,
          multiplier: p.multiplier,
          hash: p.integrityHash,
        })),
        metadata: {
          total: products.length,
          timestamp: new Date().toISOString(),
          version: '2.0',
        },
      },
      null,
      2,
    );
  }

  /**
   * Generar reporte de procesamiento
   */
  generateReport(products: Product[]): string {
    const report = `
╔════════════════════════════════════════════════════════════════════╗
║           REPORTE DE PROCESAMIENTO DE PRODUCTOS CSV                ║
╚════════════════════════════════════════════════════════════════════╝

📊 ESTADÍSTICAS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  Total procesados: ${this.stats.processed}
  Errores: ${this.stats.errors}
  Duplicados: ${this.stats.duplicates}
  Tasa de éxito: ${((this.stats.processed / (this.stats.processed + this.stats.errors)) * 100).toFixed(2)}%

📈 DISTRIBUCIÓN POR NIVEL
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${this.getDistributionByLevel(products)}

🌍 DISTRIBUCIÓN POR IDIOMA
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${this.getDistributionByLanguage(products)}

💰 ANÁLISIS DE PRECIOS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  Precio mínimo: $${Math.min(...products.map((p) => p.price || 0)).toFixed(2)}
  Precio máximo: $${Math.max(...products.map((p) => p.price || 0)).toFixed(2)}
  Precio promedio: $${(products.reduce((sum, p) => sum + (p.price || 0), 0) / products.length).toFixed(2)}
  Ingresos potenciales: $${products.reduce((sum, p) => sum + (p.price || 0), 0).toFixed(2)}

📁 ARCHIVOS GENERADOS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ✓ import-products-csv.sql (Script SQL)
  ✓ products-enriched.json (Datos enriquecidos)
  ✓ products-import-report.txt (Este reporte)

✅ PRÓXIMOS PASOS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  1. Ejecutar: mysql < import-products-csv.sql
  2. Verificar: SELECT COUNT(*) FROM yinAITechYangProducts;
  3. Sincronizar: npm run sync:products
  4. Activar: npm run activate:workflows

╔════════════════════════════════════════════════════════════════════╗
║              PROCESAMIENTO COMPLETADO EXITOSAMENTE                ║
╚════════════════════════════════════════════════════════════════════╝
`;

    return report;
  }

  /**
   * Obtener distribución por nivel
   */
  private getDistributionByLevel(products: Product[]): string {
    const dist: Record<string, number> = {};
    products.forEach((p) => {
      dist[p.level || 'unknown'] = (dist[p.level || 'unknown'] || 0) + 1;
    });

    return Object.entries(dist)
      .map(([level, count]) => `  ${level}: ${count} (${((count / products.length) * 100).toFixed(1)}%)`)
      .join('\n');
  }

  /**
   * Obtener distribución por idioma
   */
  private getDistributionByLanguage(products: Product[]): string {
    const dist: Record<string, number> = {};
    products.forEach((p) => {
      dist[p.language || 'unknown'] = (dist[p.language || 'unknown'] || 0) + 1;
    });

    return Object.entries(dist)
      .map(([lang, count]) => `  ${lang}: ${count} (${((count / products.length) * 100).toFixed(1)}%)`)
      .join('\n');
  }

  /**
   * Procesar y guardar
   */
  async process(inputFile: string, outputDir: string = './imports'): Promise<void> {
    console.log('\n' + '═'.repeat(70));
    console.log('📥 PROCESANDO PRODUCTOS CSV');
    console.log('═'.repeat(70) + '\n');

    try {
      // Crear directorio de salida
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }

      // Parsear CSV
      console.log(`📖 Leyendo archivo: ${inputFile}`);
      const products = this.parseCSV(inputFile);
      console.log(`✓ ${products.length} productos parseados\n`);

      // Enriquecer productos
      console.log('🔧 Enriqueciendo datos...');
      const enriched = this.enrichProducts(products);
      console.log(`✓ ${enriched.length} productos enriquecidos\n`);

      // Generar SQL
      console.log('💾 Generando SQL...');
      const sql = this.generateInsertSQL(enriched);
      const sqlFile = path.join(outputDir, 'import-products-csv.sql');
      fs.writeFileSync(sqlFile, sql);
      console.log(`✓ SQL guardado: ${sqlFile}\n`);

      // Generar JSON
      console.log('📋 Generando JSON...');
      const json = this.generateJSON(enriched);
      const jsonFile = path.join(outputDir, 'products-enriched.json');
      fs.writeFileSync(jsonFile, json);
      console.log(`✓ JSON guardado: ${jsonFile}\n`);

      // Generar reporte
      console.log('📊 Generando reporte...');
      const report = this.generateReport(enriched);
      const reportFile = path.join(outputDir, 'products-import-report.txt');
      fs.writeFileSync(reportFile, report);
      console.log(`✓ Reporte guardado: ${reportFile}\n`);

      console.log(report);
      console.log('✅ PROCESAMIENTO COMPLETADO\n');
    } catch (err: any) {
      console.error('❌ Error:', err.message);
      process.exit(1);
    }
  }
}

// Main
async function main() {
  const inputFile = process.argv[2] || '/home/ubuntu/upload/products_rows.csv';
  const outputDir = process.argv[3] || './imports';

  const processor = new CSVProductProcessor();
  await processor.process(inputFile, outputDir);
}

main();
