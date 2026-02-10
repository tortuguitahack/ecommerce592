# Catalog Import Guide - 10,000 Products

This guide explains how to import and manage 10,000 products from the Stripe catalog.

## Overview

The catalog import system provides:
- Bulk import of 10,000+ products from CSV
- Stripe link validation and synchronization
- Automatic categorization of products
- Data integrity checks
- Real-time statistics and analytics
- Webhook integration for payment processing

## CSV Format

The input CSV file should have:
```
id,title,price,stripe_link,status,error
FILE_GOD-141494,Product Title,9.99,https://buy.stripe.com/...,SUCCESS,
```

## Import Process

1. Navigate to `/catalog-import`
2. Click "Start Import"
3. Monitor progress in real-time
4. Review statistics after completion

## Automatic Categorization

Products are categorized by keywords:
- AI & Automation
- Business & Sales
- Development
- Finance
- Health & Wellness
- Lifestyle
- Other

## Data Validation

Validates:
- Required fields (id, title, price, stripe_link)
- Price format and value
- Stripe link format
- Duplicate detection
- Data consistency

## API Endpoints

- `POST /api/trpc/catalogImport.importFromCSV`
- `GET /api/trpc/catalogImport.getStatistics`
- `GET /api/trpc/catalogImport.validateIntegrity`
- `POST /api/trpc/catalogImport.syncWithStripe`

## Performance

- Import time: ~5-10 seconds for 10,000 products
- Database queries: Batched in groups of 100
- Memory usage: ~50-100MB

## Best Practices

1. Backup database before large imports
2. Validate CSV before importing
3. Monitor import progress in real-time
4. Review errors after import completes
5. Test payment flow with sample products
6. Monitor webhook delivery for payment events
