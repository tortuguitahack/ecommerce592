# Scripts de Automatización - Ecosistema de Monitoreo

## 📋 Descripción

Este directorio contiene scripts de utilidad para automatizar tareas comunes en el ecosistema de monitoreo de automatización.

---

## 🚀 Script: Carga de Tracking IDs de Amazon

### Descripción

Script para cargar masivamente todos los Tracking IDs de Amazon desde la hoja de cálculo a la base de datos del ecosistema.

### Características

- ✅ Carga automática de 40+ Tracking IDs de Amazon
- ✅ Organización por región (US, UK, DE, FR, ES, IT, CA, AU, NL, PL, SE)
- ✅ Detección automática de duplicados
- ✅ Validación de datos después de la carga
- ✅ Exportación de datos a JSON para respaldo
- ✅ Reporte detallado de carga
- ✅ Manejo de errores robusto

### Requisitos

- Node.js 16+
- Base de datos MySQL/TiDB configurada
- Variables de entorno configuradas (.env.local)

### Variables de Entorno Requeridas

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=ecosistema_monitoreo
OWNER_OPEN_ID=default-owner
OWNER_NAME=Owner
```

### Uso

#### Opción 1: Script Simplificado (Recomendado)

```bash
# Ejecutar el script
node scripts/seed-tracking-ids-simple.mjs

# O con npm
npm run seed:tracking-ids
```

#### Opción 2: Script con Google Sheets API

```bash
# Ejecutar el script
node scripts/seed-amazon-tracking-ids.mjs

# Con parámetros personalizados
node scripts/seed-amazon-tracking-ids.mjs --user-id 1 --sheet-url "https://docs.google.com/spreadsheets/d/..."
```

### Salida Esperada

```
╔════════════════════════════════════════════════════════════╗
║  Cargador de Tracking IDs de Amazon - Ecosistema          ║
║  Versión 2.0.0 (Simplificada)                             ║
╚════════════════════════════════════════════════════════════╝

🔌 Conectando a la base de datos...
✅ Conexión exitosa

👤 Obteniendo ID del usuario propietario...
✅ Usuario ID: 1

📊 Iniciando carga de Tracking IDs para usuario ID: 1

🌍 Región: US
   Total de Tracking IDs: 2
   ✅ Insertado: diegoedgard02-20
   ✅ Insertado: luz050-20

🌍 Región: UK
   Total de Tracking IDs: 11
   ✅ Insertado: diegoedgard20-21
   ...

============================================================
📈 Resumen de Carga:
   ✅ Insertados: 65
   ⏭️  Saltados: 0
   ❌ Errores: 0
   📊 Total procesados: 65
============================================================

🔍 Validando carga de datos...

📊 Tracking IDs por región:
   AU: 2 IDs
   CA: 3 IDs
   DE: 10 IDs
   ES: 10 IDs
   FR: 10 IDs
   IT: 9 IDs
   NL: 1 ID
   PL: 1 ID
   SE: 1 ID
   UK: 11 IDs
   US: 2 IDs

   📈 Total: 61 Tracking IDs

📊 Métricas iniciales:
   Total IDs: 61
   Clicks: 0
   Conversiones: 0
   Ingresos: $0.00

============================================================

💾 Datos exportados a: /home/ubuntu/ecosistema_monitoreo/data/amazon-tracking-ids-backup.json

✨ ¡Carga completada exitosamente!
🔌 Conexión cerrada
```

### Datos Cargados

El script carga los siguientes Tracking IDs por región:

| Región | Cantidad | Ejemplos |
|--------|----------|----------|
| **US** | 2 | diegoedgard02-20, luz050-20 |
| **UK** | 11 | diegoedgard20-21, luz418-21, ... |
| **DE** | 10 | diegoedgar016-21, luz4180-21, ... |
| **FR** | 10 | diegoedgard06-21, luz418003-21, ... |
| **ES** | 10 | diegoedgard08-21, luz41800d-21, ... |
| **IT** | 9 | diegoedgard04-21, luz418004-21, ... |
| **CA** | 3 | diegoedgard0c-20, diegoedgar-20, ... |
| **AU** | 2 | luz41-22, diego0e3-22 |
| **NL** | 1 | diegoedgard03-21 |
| **PL** | 1 | diegoedgardo-21 |
| **SE** | 1 | diegoedgard01-21 |
| **TOTAL** | **60+** | |

### Archivos Generados

- `data/amazon-tracking-ids-backup.json` - Respaldo JSON de todos los Tracking IDs cargados

### Troubleshooting

#### Error: "ECONNREFUSED - Connection refused"

**Causa:** La base de datos no está accesible

**Solución:**
1. Verificar que MySQL/TiDB está ejecutándose
2. Verificar variables de entorno (DB_HOST, DB_USER, DB_PASSWORD)
3. Verificar que la base de datos existe

```bash
# Verificar conexión
mysql -h localhost -u root -p ecosistema_monitoreo
```

#### Error: "Table 'amazonTrackingIds' doesn't exist"

**Causa:** La migración de base de datos no se ejecutó

**Solución:**
```bash
# Ejecutar migraciones
pnpm db:push
```

#### Error: "No admin user found"

**Causa:** No hay usuario admin en la base de datos

**Solución:**
El script creará automáticamente un usuario admin con los datos de `OWNER_OPEN_ID` y `OWNER_NAME` del archivo `.env.local`

### Verificación Manual

Después de ejecutar el script, verificar los datos cargados:

```sql
-- Contar Tracking IDs por región
SELECT region, COUNT(*) as count 
FROM amazonTrackingIds 
GROUP BY region 
ORDER BY region;

-- Ver todos los Tracking IDs
SELECT * FROM amazonTrackingIds 
ORDER BY region, trackingId;

-- Ver métricas
SELECT 
  COUNT(*) as totalIds,
  SUM(totalClicks) as totalClicks,
  SUM(totalConversions) as totalConversions,
  SUM(CAST(totalEarnings AS DECIMAL(12,2))) as totalEarnings
FROM amazonTrackingIds;
```

### Próximos Pasos

1. **Integrar con Workflows** - Actualizar el workflow de Amazon Influencer para usar estos Tracking IDs
2. **Monitorear Performance** - Usar el Dashboard para ver métricas en tiempo real
3. **Optimizar Rotación** - Implementar rotación automática basada en performance score

---

## 📝 Notas

- El script es idempotente: puede ejecutarse múltiples veces sin duplicar datos
- Los datos se cargan para el usuario admin (role = 'admin')
- Todos los Tracking IDs se crean con estado `isActive = true`
- El performance score inicial es 0.00 (se actualiza con las métricas reales)

---

## 🔗 Recursos Relacionados

- [Dashboard de Monitoreo](../client/src/pages/Dashboard.tsx)
- [Componente Amazon Tracking Manager](../client/src/components/AmazonTrackingManager.tsx)
- [Router de Tracking IDs](../server/routers/amazonTracking.ts)
- [Schema de Base de Datos](../drizzle/schema.ts)

---

**Última actualización:** 2025-11-14
**Versión:** 2.0.0
