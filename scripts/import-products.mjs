import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Leer archivo CSV
const csvPath = '/home/ubuntu/upload/products.csv';
const csvContent = fs.readFileSync(csvPath, 'utf-8');

// Parsear CSV
const records = parse(csvContent, {
  columns: true,
  skip_empty_lines: true,
});

console.log(`✅ CSV parseado: ${records.length} productos encontrados`);

// Procesar productos
const products = records.map((record, index) => ({
  id: record.id || `prod_${Date.now()}_${index}`,
  name: record.Name || 'Sin nombre',
  type: record.Type || 'service',
  description: record.Description || 'Producto digital premium',
  price: 99.99 + (index % 10) * 10, // Precio variado entre 99.99 y 189.99
  currency: 'USD',
  createdAt: new Date(record['Date (UTC)'] || new Date()).toISOString(),
  stripeProductId: record.id,
  downloadUrl: `https://storage.example.com/products/${record.id}/download.zip`,
  category: 'Apollo IA Workflow',
  active: true,
}));

// Guardar como JSON
const outputPath = path.join(__dirname, '../data/products.json');
const outputDir = path.dirname(outputPath);

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

fs.writeFileSync(outputPath, JSON.stringify(products, null, 2));

console.log(`✅ Productos guardados en: ${outputPath}`);
console.log(`📊 Total de productos: ${products.length}`);
console.log(`💰 Rango de precios: $${Math.min(...products.map(p => p.price))} - $${Math.max(...products.map(p => p.price))}`);

// Mostrar primeros 5 productos
console.log('\n📦 Primeros 5 productos:');
products.slice(0, 5).forEach((p, i) => {
  console.log(`  ${i + 1}. ${p.name} - $${p.price}`);
});
