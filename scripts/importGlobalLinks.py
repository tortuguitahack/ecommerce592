#!/usr/bin/env python3

import csv
import sys
import os
import time
from pathlib import Path

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))

# Database connection
import mysql.connector
from mysql.connector import Error

def get_db_connection():
    """Create database connection from DATABASE_URL"""
    try:
        from urllib.parse import urlparse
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

def extract_category(title):
    """Extract category from product title"""
    title_lower = title.lower()
    
    categories = {
        'AI & Automation': ['ai', 'automation', 'automate', 'llm', 'gpt', 'claude', 'workflow'],
        'Finance': ['trading', 'stock', 'crypto', 'defi', 'forex', 'investment'],
        'Health & Wellness': ['health', 'fitness', 'wellness', 'sleep', 'longevity', 'diet'],
        'Business & Sales': ['sales', 'marketing', 'copywriting', 'high ticket', 'business', 'entrepreneur'],
        'Development': ['code', 'coding', 'dev', 'development', 'saas', 'game dev', 'devops'],
        'Lifestyle': ['youtube', 'growth', 'mindset', 'flow state', 'productivity', 'lifestyle'],
        'Digital Products': ['digital product', 'template', 'guide', 'course', 'ebook', 'pack'],
    }
    
    for category, keywords in categories.items():
        if any(keyword in title_lower for keyword in keywords):
            return category
    
    return 'Other'

def import_products(csv_path):
    """Import products from CSV"""
    connection = get_db_connection()
    if not connection:
        return
    
    cursor = connection.cursor()
    
    imported = 0
    updated = 0
    failed = 0
    errors = []
    
    try:
        print(f"📖 Reading CSV file: {csv_path}")
        
        with open(csv_path, 'r', encoding='utf-8') as csvfile:
            reader = csv.DictReader(csvfile)
            total = sum(1 for _ in open(csv_path)) - 1  # Subtract header
            
            print(f"📊 Total products to import: {total}")
            
            for idx, row in enumerate(reader, 1):
                try:
                    title = row.get('Title', '').strip()
                    stripe_link = row.get('Stripe_Link', '').strip()
                    gumroad_link = row.get('Gumroad_Link', '').strip()
                    lemon_link = row.get('Lemon_Link', '').strip()
                    whop_link = row.get('Whop_Link', '').strip()
                    kofi_link = row.get('Ko-fi_Link', '').strip()
                    status = row.get('Status', 'ACTIVE').strip()
                    
                    if not title or status != 'ACTIVE':
                        failed += 1
                        continue
                    
                    category = extract_category(title)
                    
                    # Check if product exists
                    cursor.execute("SELECT id FROM products WHERE name = %s", (title,))
                    existing = cursor.fetchone()
                    
                    if existing:
                        # Update existing product
                        cursor.execute("""
                            UPDATE products 
                            SET stripeLink = %s, gumroadLink = %s, lemonLink = %s, 
                                whopLink = %s, kofiLink = %s, category = %s, 
                                isActive = 1, updatedAt = NOW()
                            WHERE id = %s
                        """, (stripe_link or None, gumroad_link or None, lemon_link or None,
                              whop_link or None, kofi_link or None, category, existing[0]))
                        updated += 1
                    else:
                        # Insert new product
                        cursor.execute("""
                            INSERT INTO products 
                            (name, description, price, currency, category, stripeLink, 
                             gumroadLink, lemonLink, whopLink, kofiLink, isActive, 
                             totalSales, totalRevenue, createdAt, updatedAt)
                            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW(), NOW())
                        """, (title, f"Multi-payment product: {title}", '9.99', 'USD', category,
                              stripe_link or None, gumroad_link or None, lemon_link or None,
                              whop_link or None, kofi_link or None, 1, 0, '0'))
                        imported += 1
                    
                    # Progress indicator
                    if idx % 100 == 0:
                        print(f"   Progress: {idx}/{total} products processed")
                        connection.commit()
                        
                except Exception as e:
                    failed += 1
                    errors.append(f"Row {idx + 1}: {str(e)}")
        
        connection.commit()
        
        print(f"\n✅ Import Complete!")
        print(f"   Imported: {imported}")
        print(f"   Updated: {updated}")
        print(f"   Failed: {failed}")
        print(f"   Total: {imported + updated + failed}")
        
        if errors:
            print(f"\n⚠️  Errors ({len(errors)}):")
            for error in errors[:10]:
                print(f"   - {error}")
            if len(errors) > 10:
                print(f"   ... and {len(errors) - 10} more")
        
        # Get statistics
        print("\n📈 Getting statistics...")
        
        cursor.execute("SELECT COUNT(*) FROM products")
        total_products = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM products WHERE isActive = 1")
        active_products = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM products WHERE stripeLink IS NOT NULL")
        stripe_count = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM products WHERE gumroadLink IS NOT NULL")
        gumroad_count = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM products WHERE lemonLink IS NOT NULL")
        lemon_count = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM products WHERE whopLink IS NOT NULL")
        whop_count = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM products WHERE kofiLink IS NOT NULL")
        kofi_count = cursor.fetchone()[0]
        
        cursor.execute("SELECT category, COUNT(*) FROM products GROUP BY category ORDER BY COUNT(*) DESC")
        categories = cursor.fetchall()
        
        print(f"\n📊 Database Statistics:")
        print(f"   Total Products: {total_products}")
        print(f"   Active Products: {active_products}")
        
        print(f"\n💳 Payment Gateway Coverage:")
        print(f"   Stripe: {stripe_count} products")
        print(f"   Gumroad: {gumroad_count} products")
        print(f"   Lemon Squeezy: {lemon_count} products")
        print(f"   Whop: {whop_count} products")
        print(f"   Ko-fi: {kofi_count} products")
        
        print(f"\n📂 Products by Category:")
        for category, count in categories:
            print(f"   {category}: {count} products")
        
        print("\n✨ Import process completed successfully!")
        
    except Exception as e:
        print(f"❌ Import error: {e}")
    finally:
        cursor.close()
        connection.close()

if __name__ == '__main__':
    csv_path = '/home/ubuntu/upload/global_links_matrix.csv'
    
    if not os.path.exists(csv_path):
        print(f"❌ CSV file not found: {csv_path}")
        sys.exit(1)
    
    print("🚀 Starting import of 1,800 products...")
    print(f"📁 CSV Path: {csv_path}\n")
    
    import_products(csv_path)
