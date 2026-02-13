#!/usr/bin/env python3

import json
import sys
import os
import time
import hashlib
from pathlib import Path
from urllib.parse import urlparse
import mysql.connector
from mysql.connector import Error

def get_db_connection():
    """Create database connection from DATABASE_URL"""
    try:
        db_url = os.getenv('DATABASE_URL')
        if not db_url:
            raise Error("DATABASE_URL not set")
        
        parsed = urlparse(db_url)
        connection = mysql.connector.connect(
            host=parsed.hostname,
            user=parsed.username,
            password=parsed.password,
            database=parsed.path.lstrip('/').split('?')[0],
            port=parsed.port or 3306,
            ssl_disabled=False,
            use_pure=True
        )
        return connection
    except Error as e:
        print(f"❌ Database connection error: {e}")
        return None

def import_products(json_path):
    """Import products from JSON"""
    connection = get_db_connection()
    if not connection:
        return
    
    cursor = connection.cursor()
    
    imported = 0
    updated = 0
    failed = 0
    duplicates = 0
    errors = []
    integrity_issues = []
    
    try:
        print(f"📖 Reading JSON file: {json_path}")
        
        with open(json_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        products = data.get('products', [])
        total = len(products)
        
        print(f"📊 Total products to import: {total}")
        
        processed_uids = set()
        
        for idx, product in enumerate(products, 1):
            try:
                uid = product.get('uid', '').strip()
                base_id = product.get('base_id', '').strip()
                title = product.get('title', '').strip()
                
                if not uid or not base_id or not title:
                    failed += 1
                    continue
                
                # Check for duplicates
                if uid in processed_uids:
                    duplicates += 1
                    continue
                processed_uids.add(uid)
                
                # Check if product exists
                cursor.execute("SELECT id FROM yinAITechYangProducts WHERE uid = %s", (uid,))
                existing = cursor.fetchone()
                
                category = product.get('category', 'service')
                level = product.get('level', 'starter')
                price = product.get('price', 9.99)
                language = product.get('language', 'en')
                avatar_color = product.get('avatar_color', 'white')
                version = product.get('version', 'v2026.0')
                description = product.get('description', '')
                source_url = product.get('source_url', '')
                ecosystem = product.get('ecosystem', 'YinAITechYang')
                original_date = product.get('original_date', '2026-01-19 22:11:17')
                
                security = product.get('security', {})
                integrity_hash = security.get('integrity_hash', '')
                watchdog = security.get('watchdog', True)
                
                if existing:
                    # Update existing product
                    cursor.execute("""
                        UPDATE yinAITechYangProducts 
                        SET title = %s, category = %s, level = %s, price = %s,
                            language = %s, avatarColor = %s, version = %s,
                            description = %s, integrityHash = %s, watchdog = %s,
                            updatedAt = NOW()
                        WHERE id = %s
                    """, (title, category, level, price, language, avatar_color,
                          version, description, integrity_hash, watchdog, existing[0]))
                    
                    product_id = existing[0]
                    updated += 1
                else:
                    # Insert new product
                    cursor.execute("""
                        INSERT INTO yinAITechYangProducts 
                        (uid, baseId, title, category, description, ecosystem, level,
                         price, language, avatarColor, version, sourceUrl, integrityHash,
                         watchdog, originalDate, createdAt, updatedAt)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW(), NOW())
                    """, (uid, base_id, title, category, description, ecosystem, level,
                          price, language, avatar_color, version, source_url, integrity_hash,
                          watchdog, original_date))
                    
                    product_id = cursor.lastrowid
                    imported += 1
                
                # Insert formats
                formats = product.get('formats', [])
                for format_item in formats:
                    format_type = format_item.get('type', '')
                    duration = format_item.get('duration', None)
                    pages = format_item.get('pages', None)
                    
                    cursor.execute("""
                        INSERT INTO productFormats (productId, type, duration, pages, createdAt)
                        VALUES (%s, %s, %s, %s, NOW())
                    """, (product_id, format_type, duration, pages))
                
                # Insert distribution
                distribution = product.get('distribution', {})
                cursor.execute("""
                    INSERT INTO productDistribution (productId, web, mobile, offline, mirrored, updatedAt)
                    VALUES (%s, %s, %s, %s, %s, NOW())
                    ON DUPLICATE KEY UPDATE web = VALUES(web), mobile = VALUES(mobile),
                    offline = VALUES(offline), mirrored = VALUES(mirrored)
                """, (product_id, distribution.get('web', True), distribution.get('mobile', True),
                      distribution.get('offline', False), distribution.get('mirrored', False)))
                
                # Insert billing
                billing = product.get('billing', {})
                cursor.execute("""
                    INSERT INTO productBilling (productId, descriptor, unitLabel, taxCode, updatedAt)
                    VALUES (%s, %s, %s, %s, NOW())
                    ON DUPLICATE KEY UPDATE descriptor = VALUES(descriptor),
                    unitLabel = VALUES(unitLabel), taxCode = VALUES(taxCode)
                """, (product_id, billing.get('descriptor', ''), billing.get('unit_label', ''),
                      billing.get('tax_code', '')))
                
                # Progress indicator
                if idx % 500 == 0:
                    print(f"   Progress: {idx}/{total} products processed")
                    connection.commit()
                    
            except Exception as e:
                failed += 1
                errors.append(f"Row {idx}: {str(e)}")
        
        connection.commit()
        
        print(f"\n✅ Import Complete!")
        print(f"   Imported: {imported}")
        print(f"   Updated: {updated}")
        print(f"   Failed: {failed}")
        print(f"   Duplicates: {duplicates}")
        print(f"   Total: {imported + updated + failed + duplicates}")
        
        if errors:
            print(f"\n⚠️  Errors ({len(errors)}):")
            for error in errors[:10]:
                print(f"   - {error}")
            if len(errors) > 10:
                print(f"   ... and {len(errors) - 10} more")
        
        # Get statistics
        print("\n📈 Getting statistics...")
        
        cursor.execute("SELECT COUNT(*) FROM yinAITechYangProducts")
        total_products = cursor.fetchone()[0]
        
        cursor.execute("SELECT category, COUNT(*) FROM yinAITechYangProducts GROUP BY category ORDER BY COUNT(*) DESC")
        categories = cursor.fetchall()
        
        cursor.execute("SELECT level, COUNT(*) FROM yinAITechYangProducts GROUP BY level ORDER BY COUNT(*) DESC")
        levels = cursor.fetchall()
        
        cursor.execute("SELECT language, COUNT(*) FROM yinAITechYangProducts GROUP BY language ORDER BY COUNT(*) DESC")
        languages = cursor.fetchall()
        
        cursor.execute("SELECT type, COUNT(*) FROM productFormats GROUP BY type ORDER BY COUNT(*) DESC")
        formats = cursor.fetchall()
        
        print(f"\n📊 Database Statistics:")
        print(f"   Total Products: {total_products}")
        
        print(f"\n📂 Products by Category:")
        for category, count in categories:
            print(f"   {category}: {count} products")
        
        print(f"\n📊 Products by Level:")
        for level, count in levels:
            print(f"   {level}: {count} products")
        
        print(f"\n🌍 Products by Language:")
        for language, count in languages:
            print(f"   {language}: {count} products")
        
        print(f"\n📁 Format Distribution:")
        for format_type, count in formats:
            print(f"   {format_type}: {count} formats")
        
        print("\n✨ Import process completed successfully!")
        
    except Exception as e:
        print(f"❌ Import error: {e}")
    finally:
        cursor.close()
        connection.close()

if __name__ == '__main__':
    json_path = '/home/ubuntu/upload/YinAITechYang_10000_products_MASTER_FIXED.json'
    
    if not os.path.exists(json_path):
        print(f"❌ JSON file not found: {json_path}")
        sys.exit(1)
    
    print("🚀 Starting import of 10,000 YinAITechYang products...")
    print(f"📁 JSON Path: {json_path}\n")
    
    import_products(json_path)
