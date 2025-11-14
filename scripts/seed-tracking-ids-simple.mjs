#!/usr/bin/env node

/**
 * Script simplificado para cargar masivamente Tracking IDs de Amazon
 * desde datos locales a la base de datos.
 *
 * Uso:
 *   node scripts/seed-tracking-ids-simple.mjs
 *
 * Este script carga todos los Tracking IDs de Amazon por región
 * desde el objeto AMAZON_TRACKING_IDS definido en este archivo.
 */

import mysql from "mysql2/promise";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

// Cargar variables de entorno
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, "../.env.local");
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

// Tracking IDs de Amazon por región (datos de la hoja de cálculo)
const AMAZON_TRACKING_IDS = {
  US: [
    "diegoedgard02-20",
    "luz050-20",
  ],
  UK: [
    "diegoedgard20-21",
    "luz418-21",
    "luz418008-21",
    "luz418102-21",
    "luz418209-21",
    "diegoedgar002-21",
    "diegoedgar02-21",
    "diegoedgar04-21",
    "diegoedgar05b-21",
    "diegoedgard-21",
    "diegoedgard20-20",
  ],
  DE: [
    "diegoedgar016-21",
    "luz4180-21",
    "luz41803-21",
    "luz418108-21",
    "luz41820b-21",
    "diegoedgar012-21",
    "diegoedgar09-21",
    "diegoedgar094-21",
    "diegoedgar0e2-21",
    "diegoedgard02-21",
  ],
  FR: [
    "diegoedgard06-21",
    "luz418003-21",
    "luz4180b-21",
    "luz41810f-21",
    "luz4182-21",
    "diegoedgar07c-21",
    "diegoedgar09e-21",
    "diegoedgar0e-21",
    "diegoedgard07-21",
    "diegoedgard0e-21",
  ],
  ES: [
    "diegoedgard08-21",
    "luz41800d-21",
    "luz4180c-21",
    "luz418103-21",
    "luz418201-21",
    "diegoedgar03-21",
    "diegoedgar09b-21",
    "diegoedgar0a-21",
    "diegoedgar0f8-21",
    "diegoedgard0c-21",
  ],
  IT: [
    "diegoedgard04-21",
    "luz418004-21",
    "luz41806-21",
    "luZ418207-21",
    "diegoedgar-21",
    "diegoedgar0b-21",
    "diegoedgard0b-21",
    "diegoedgard0d-21",
    "diegoedgard0f-21",
  ],
  CA: [
    "diegoedgard0c-20",
    "diegoedgar-20",
    "diego09a4-20",
  ],
  AU: [
    "luz41-22",
    "diego0e3-22",
  ],
  NL: [
    "diegoedgard03-21",
  ],
  PL: [
    "diegoedgardo-21",
  ],
  SE: [
    "diegoedgard01-21",
  ],
};

// Función para conectar a la base de datos
async function connectDatabase() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "ecosistema_monitoreo",
  });

  return connection;
}

// Función para obtener el ID del usuario propietario
async function getOwnerUserId(connection) {
  try {
    const [rows] = await connection.query(
      "SELECT id FROM users WHERE role = 'admin' LIMIT 1"
    );

    if (rows.length === 0) {
      console.warn(
        "⚠️  No admin user found. Creating default admin user..."
      );
      // Crear usuario admin por defecto
      const openId = process.env.OWNER_OPEN_ID || "default-owner";
      const name = process.env.OWNER_NAME || "Owner";

      await connection.query(
        "INSERT INTO users (openId, name, role) VALUES (?, ?, ?)",
        [openId, name, "admin"]
      );

      const [newRows] = await connection.query(
        "SELECT id FROM users WHERE openId = ?",
        [openId]
      );

      return newRows[0].id;
    }

    return rows[0].id;
  } catch (error) {
    console.error("❌ Error getting owner user ID:", error);
    throw error;
  }
}

// Función para cargar Tracking IDs en la base de datos
async function seedTrackingIds(connection, userId) {
  let totalInserted = 0;
  let totalSkipped = 0;
  let totalErrors = 0;

  try {
    console.log(`\n📊 Iniciando carga de Tracking IDs para usuario ID: ${userId}\n`);

    for (const [region, trackingIds] of Object.entries(AMAZON_TRACKING_IDS)) {
      console.log(`\n🌍 Región: ${region}`);
      console.log(`   Total de Tracking IDs: ${trackingIds.length}`);

      for (const trackingId of trackingIds) {
        try {
          // Verificar si ya existe
          const [existing] = await connection.query(
            "SELECT id FROM amazonTrackingIds WHERE userId = ? AND region = ? AND trackingId = ?",
            [userId, region, trackingId]
          );

          if (existing.length > 0) {
            console.log(`   ⏭️  Saltado (ya existe): ${trackingId}`);
            totalSkipped++;
            continue;
          }

          // Insertar nuevo Tracking ID
          await connection.query(
            `INSERT INTO amazonTrackingIds 
             (userId, region, trackingId, isActive, performanceScore, totalClicks, totalConversions, totalEarnings, createdAt, updatedAt) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
            [userId, region, trackingId, true, "0.00", 0, 0, "0.00"]
          );

          console.log(`   ✅ Insertado: ${trackingId}`);
          totalInserted++;
        } catch (error) {
          console.error(`   ❌ Error insertando ${trackingId}:`, error.message);
          totalErrors++;
        }
      }
    }

    console.log(`\n${"=".repeat(60)}`);
    console.log(`📈 Resumen de Carga:`);
    console.log(`   ✅ Insertados: ${totalInserted}`);
    console.log(`   ⏭️  Saltados: ${totalSkipped}`);
    console.log(`   ❌ Errores: ${totalErrors}`);
    console.log(`   📊 Total procesados: ${totalInserted + totalSkipped + totalErrors}`);
    console.log(`${"=".repeat(60)}\n`);

    return { totalInserted, totalSkipped, totalErrors };
  } catch (error) {
    console.error("❌ Error during seeding:", error);
    throw error;
  }
}

// Función para validar la carga
async function validateSeeding(connection, userId) {
  try {
    console.log("\n🔍 Validando carga de datos...\n");

    const [trackingIds] = await connection.query(
      "SELECT region, COUNT(*) as count FROM amazonTrackingIds WHERE userId = ? GROUP BY region ORDER BY region",
      [userId]
    );

    if (trackingIds.length === 0) {
      console.warn("⚠️  No Tracking IDs found in database");
      return;
    }

    console.log("📊 Tracking IDs por región:");
    let totalCount = 0;
    for (const row of trackingIds) {
      console.log(`   ${row.region}: ${row.count} IDs`);
      totalCount += row.count;
    }

    console.log(`\n   📈 Total: ${totalCount} Tracking IDs`);

    // Obtener métricas
    const [metrics] = await connection.query(
      `SELECT 
        COUNT(*) as totalIds,
        SUM(CAST(totalClicks AS UNSIGNED)) as totalClicks,
        SUM(CAST(totalConversions AS UNSIGNED)) as totalConversions,
        SUM(CAST(totalEarnings AS DECIMAL(12,2))) as totalEarnings
       FROM amazonTrackingIds WHERE userId = ?`,
      [userId]
    );

    console.log(`\n📊 Métricas iniciales:`);
    console.log(`   Total IDs: ${metrics[0].totalIds}`);
    console.log(`   Clicks: ${metrics[0].totalClicks || 0}`);
    console.log(`   Conversiones: ${metrics[0].totalConversions || 0}`);
    console.log(`   Ingresos: $${parseFloat(metrics[0].totalEarnings || 0).toFixed(2)}`);
    console.log(`\n${"=".repeat(60)}\n`);
  } catch (error) {
    console.error("❌ Error validating seeding:", error);
  }
}

// Función para exportar datos a JSON
async function exportToJson(connection, userId) {
  try {
    const [trackingIds] = await connection.query(
      "SELECT * FROM amazonTrackingIds WHERE userId = ? ORDER BY region, trackingId",
      [userId]
    );

    const outputPath = path.join(__dirname, "../data/amazon-tracking-ids-backup.json");
    const outputDir = path.dirname(outputPath);

    // Crear directorio si no existe
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    fs.writeFileSync(outputPath, JSON.stringify(trackingIds, null, 2));
    console.log(`\n💾 Datos exportados a: ${outputPath}`);
  } catch (error) {
    console.error("❌ Error exporting data:", error);
  }
}

// Función principal
async function main() {
  let connection;

  try {
    console.log(`
╔════════════════════════════════════════════════════════════╗
║  Cargador de Tracking IDs de Amazon - Ecosistema          ║
║  Versión 2.0.0 (Simplificada)                             ║
╚════════════════════════════════════════════════════════════╝
    `);

    // Conectar a la base de datos
    console.log("🔌 Conectando a la base de datos...");
    connection = await connectDatabase();
    console.log("✅ Conexión exitosa\n");

    // Obtener ID del usuario propietario
    console.log("👤 Obteniendo ID del usuario propietario...");
    const userId = await getOwnerUserId(connection);
    console.log(`✅ Usuario ID: ${userId}\n`);

    // Cargar Tracking IDs
    const result = await seedTrackingIds(connection, userId);

    // Validar carga
    await validateSeeding(connection, userId);

    // Exportar a JSON para respaldo
    await exportToJson(connection, userId);

    console.log("✨ ¡Carga completada exitosamente!");
  } catch (error) {
    console.error("❌ Error fatal:", error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log("🔌 Conexión cerrada");
    }
  }
}

// Ejecutar script
main().catch((error) => {
  console.error("❌ Error no capturado:", error);
  process.exit(1);
});
