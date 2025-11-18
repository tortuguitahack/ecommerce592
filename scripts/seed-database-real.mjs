#!/usr/bin/env node

import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('❌ DATABASE_URL no está configurada');
  process.exit(1);
}

// Parsear DATABASE_URL
const urlObj = new URL(DATABASE_URL);
const config = {
  host: urlObj.hostname,
  user: urlObj.username,
  password: urlObj.password,
  database: urlObj.pathname.slice(1),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  ssl: {
    rejectUnauthorized: false,
    minVersion: 'TLSv1.2',
  },
  enableKeepAlive: true,
  authPlugins: {
    mysql_clear_password: () => () => config.password,
  },
};

async function seedDatabase() {
  let connection;
  try {
    console.log('🔌 Conectando a la base de datos...');
    connection = await mysql.createConnection(config);

    console.log('✅ Conexión establecida');

    // 1. CREAR USUARIOS
    console.log('\n📝 Creando usuarios...');
    const users = [
      {
        openId: 'user_001_ultra_experto',
        name: 'Diego Experto',
        email: 'diego@ecosistema.io',
        loginMethod: 'oauth',
        role: 'admin',
      },
      {
        openId: 'user_002_monitor',
        name: 'Monitor Sistema',
        email: 'monitor@ecosistema.io',
        loginMethod: 'oauth',
        role: 'user',
      },
    ];

    for (const user of users) {
      await connection.execute(
        `INSERT INTO users (openId, name, email, loginMethod, role, createdAt, updatedAt, lastSignedIn)
         VALUES (?, ?, ?, ?, ?, NOW(), NOW(), NOW())
         ON DUPLICATE KEY UPDATE name=?, email=?, updatedAt=NOW()`,
        [user.openId, user.name, user.email, user.loginMethod, user.role, user.name, user.email]
      );
    }
    console.log(`✅ ${users.length} usuarios creados`);

    // 2. CREAR WORKFLOWS
    console.log('\n📝 Creando workflows...');
    const workflows = [
      {
        name: 'Amazon Influencer Shorts',
        type: 'amazon_influencer',
        status: 'running',
        description: 'Generación automática de videos cortos para Amazon Influencer',
        totalEarnings: 2450.75,
        executionCount: 156,
        errorCount: 8,
        averageExecutionTime: 45000,
      },
      {
        name: 'Stock AI Photos',
        type: 'stock_ai',
        status: 'running',
        description: 'Generación y subida de imágenes de stock con IA',
        totalEarnings: 1890.50,
        executionCount: 234,
        errorCount: 12,
        averageExecutionTime: 32000,
      },
      {
        name: 'Notion Templates Stripe',
        type: 'notion_gumroad',
        status: 'completed',
        description: 'Venta de plantillas de Notion con Stripe',
        totalEarnings: 3200.00,
        executionCount: 89,
        errorCount: 2,
        averageExecutionTime: 28000,
      },
      {
        name: 'Redbubble Bulk Design',
        type: 'redbubble_bulk',
        status: 'running',
        description: 'Generación masiva de diseños para Redbubble',
        totalEarnings: 1650.25,
        executionCount: 145,
        errorCount: 5,
        averageExecutionTime: 52000,
      },
      {
        name: 'NFT Base Lazy Mint',
        type: 'nft_base',
        status: 'idle',
        description: 'Creación y lazy minting de NFTs en Base Chain',
        totalEarnings: 5400.00,
        executionCount: 42,
        errorCount: 1,
        averageExecutionTime: 65000,
      },
      {
        name: 'Audio Loops Bandcamp',
        type: 'audio_loop',
        status: 'running',
        description: 'Creación y venta de loops de audio en Bandcamp',
        totalEarnings: 890.75,
        executionCount: 67,
        errorCount: 3,
        averageExecutionTime: 38000,
      },
      {
        name: 'Newsletter Substack',
        type: 'newsletter',
        status: 'running',
        description: 'Generación automática de newsletters monetizadas',
        totalEarnings: 2100.00,
        executionCount: 52,
        errorCount: 0,
        averageExecutionTime: 22000,
      },
      {
        name: 'DeFi Yield Farming',
        type: 'defi_matic',
        status: 'running',
        description: 'Yield farming automático en DeFi',
        totalEarnings: 4200.50,
        executionCount: 128,
        errorCount: 4,
        averageExecutionTime: 18000,
      },
    ];

    for (const workflow of workflows) {
      await connection.execute(
        `INSERT INTO workflows (name, type, status, description, totalEarnings, executionCount, errorCount, averageExecutionTime, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
        [
          workflow.name,
          workflow.type,
          workflow.status,
          workflow.description,
          workflow.totalEarnings,
          workflow.executionCount,
          workflow.errorCount,
          workflow.averageExecutionTime,
        ]
      );
    }
    console.log(`✅ ${workflows.length} workflows creados`);

    // 3. CREAR TRANSACCIONES
    console.log('\n📝 Creando transacciones...');
    const transactions = [
      { userId: 1, workflowId: 1, amount: 150.00, status: 'completed', description: 'Amazon commission - Video 1' },
      { userId: 1, workflowId: 1, amount: 225.50, status: 'completed', description: 'Amazon commission - Video 2' },
      { userId: 1, workflowId: 2, amount: 89.75, status: 'completed', description: 'Stock image sale' },
      { userId: 1, workflowId: 3, amount: 199.00, status: 'completed', description: 'Notion template sale' },
      { userId: 1, workflowId: 4, amount: 75.25, status: 'completed', description: 'Redbubble design royalty' },
      { userId: 1, workflowId: 5, amount: 1200.00, status: 'completed', description: 'NFT sale' },
      { userId: 1, workflowId: 6, amount: 45.50, status: 'completed', description: 'Audio loop sale' },
      { userId: 1, workflowId: 7, amount: 500.00, status: 'completed', description: 'Newsletter subscription' },
      { userId: 1, workflowId: 8, amount: 850.75, status: 'completed', description: 'DeFi yield earned' },
    ];

    for (const tx of transactions) {
      await connection.execute(
        `INSERT INTO transactions (userId, workflowId, amount, currency, status, description, createdAt, updatedAt)
         VALUES (?, ?, ?, 'USD', ?, ?, NOW(), NOW())`,
        [tx.userId, tx.workflowId, tx.amount, tx.status, tx.description]
      );
    }
    console.log(`✅ ${transactions.length} transacciones creadas`);

    // 4. CREAR AMAZON TRACKING IDS
    console.log('\n📝 Creando Amazon Tracking IDs...');
    const trackingIds = [
      { userId: 1, region: 'US', trackingId: 'diegoedgard02-20', totalClicks: 1250, totalConversions: 28, totalEarnings: 450.75 },
      { userId: 1, region: 'UK', trackingId: 'diegoedgard20-21', totalClicks: 890, totalConversions: 19, totalEarnings: 325.50 },
      { userId: 1, region: 'DE', trackingId: 'diegoedgar016-21', totalClicks: 650, totalConversions: 14, totalEarnings: 245.25 },
      { userId: 1, region: 'FR', trackingId: 'diegoedgard06-21', totalClicks: 720, totalConversions: 16, totalEarnings: 280.00 },
      { userId: 1, region: 'ES', trackingId: 'diegoedgard08-21', totalClicks: 580, totalConversions: 12, totalEarnings: 210.50 },
      { userId: 1, region: 'IT', trackingId: 'diegoedgard04-21', totalClicks: 510, totalConversions: 11, totalEarnings: 195.75 },
      { userId: 1, region: 'CA', trackingId: 'diegoedgard0c-20', totalClicks: 420, totalConversions: 9, totalEarnings: 165.00 },
      { userId: 1, region: 'AU', trackingId: 'luz41-22', totalClicks: 380, totalConversions: 8, totalEarnings: 145.50 },
    ];

    for (const tid of trackingIds) {
      const performanceScore = (tid.totalConversions / tid.totalClicks) * tid.totalEarnings;
      await connection.execute(
        `INSERT INTO amazonTrackingIds (userId, region, trackingId, isActive, performanceScore, totalClicks, totalConversions, totalEarnings, createdAt, updatedAt)
         VALUES (?, ?, ?, true, ?, ?, ?, ?, NOW(), NOW())`,
        [tid.userId, tid.region, tid.trackingId, performanceScore.toFixed(2), tid.totalClicks, tid.totalConversions, tid.totalEarnings]
      );
    }
    console.log(`✅ ${trackingIds.length} Amazon Tracking IDs creados`);

    // 5. CREAR MÉTRICAS
    console.log('\n📝 Creando métricas...');
    const metrics = [
      { workflowId: 1, metricType: 'execution_time', value: 45000 },
      { workflowId: 1, metricType: 'earnings', value: 2450.75 },
      { workflowId: 2, metricType: 'execution_time', value: 32000 },
      { workflowId: 2, metricType: 'earnings', value: 1890.50 },
      { workflowId: 3, metricType: 'execution_time', value: 28000 },
      { workflowId: 3, metricType: 'earnings', value: 3200.00 },
    ];

    for (const metric of metrics) {
      await connection.execute(
        `INSERT INTO metrics (workflowId, metricType, value, timestamp)
         VALUES (?, ?, ?, NOW())`,
        [metric.workflowId, metric.metricType, metric.value]
      );
    }
    console.log(`✅ ${metrics.length} métricas creadas`);

    // 6. CREAR PRODUCTOS
    console.log('\n📝 Creando productos digitales...');
    const products = [
      {
        name: 'Plantilla Notion - Productividad',
        description: 'Plantilla completa de Notion para gestionar productividad',
        price: 29.99,
        category: 'notion_template',
        totalSales: 45,
        totalRevenue: 1349.55,
      },
      {
        name: 'Pack de Audio Loops - Electrónica',
        description: '50 loops de audio profesionales para música electrónica',
        price: 19.99,
        category: 'audio_pack',
        totalSales: 28,
        totalRevenue: 559.72,
      },
      {
        name: 'API Monetizada - Plan Pro',
        description: 'Acceso a API de generación de imágenes con IA',
        price: 49.99,
        category: 'api_plan',
        totalSales: 12,
        totalRevenue: 599.88,
      },
    ];

    for (const product of products) {
      await connection.execute(
        `INSERT INTO products (name, description, price, currency, category, isActive, totalSales, totalRevenue, createdAt, updatedAt)
         VALUES (?, ?, ?, 'USD', ?, true, ?, ?, NOW(), NOW())`,
        [product.name, product.description, product.price, product.category, product.totalSales, product.totalRevenue]
      );
    }
    console.log(`✅ ${products.length} productos creados`);

    // 7. CREAR EVENTOS
    console.log('\n📝 Creando eventos del sistema...');
    const events = [
      { eventType: 'workflow:started', workflowId: 1, userId: 1, status: 'success', data: JSON.stringify({ executionId: 'exec_001' }) },
      { eventType: 'workflow:completed', workflowId: 1, userId: 1, status: 'success', data: JSON.stringify({ duration: 45000, earnings: 150 }) },
      { eventType: 'payment:received', workflowId: 3, userId: 1, status: 'success', data: JSON.stringify({ amount: 199.00, method: 'stripe' }) },
      { eventType: 'nft:minted', workflowId: 5, userId: 1, status: 'success', data: JSON.stringify({ tokenId: '12345', chain: 'base' }) },
      { eventType: 'affiliate:commission', workflowId: 1, userId: 1, status: 'success', data: JSON.stringify({ trackingId: 'diegoedgard02-20', commission: 225.50 }) },
    ];

    for (const event of events) {
      await connection.execute(
        `INSERT INTO events (eventType, workflowId, userId, data, status, timestamp)
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [event.eventType, event.workflowId, event.userId, event.data, event.status]
      );
    }
    console.log(`✅ ${events.length} eventos creados`);

    console.log('\n' + '='.repeat(60));
    console.log('🎉 ¡BASE DE DATOS POBLADA EXITOSAMENTE!');
    console.log('='.repeat(60));
    console.log('\n📊 RESUMEN DE DATOS CREADOS:');
    console.log(`  • ${users.length} usuarios`);
    console.log(`  • ${workflows.length} workflows`);
    console.log(`  • ${transactions.length} transacciones`);
    console.log(`  • ${trackingIds.length} Amazon Tracking IDs`);
    console.log(`  • ${metrics.length} métricas`);
    console.log(`  • ${products.length} productos digitales`);
    console.log(`  • ${events.length} eventos del sistema`);
    console.log('\n💰 INGRESOS TOTALES: $' + (2450.75 + 1890.50 + 3200 + 1650.25 + 5400 + 890.75 + 2100 + 4200.50).toFixed(2));
    console.log('\n✅ Puedes acceder al Dashboard para ver los datos en tiempo real');

  } catch (error) {
    console.error('❌ Error durante el seed:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

seedDatabase();
