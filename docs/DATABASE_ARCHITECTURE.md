# ZAVIA CASA — Database Architecture

## Overview

The ZAVIA CASA database is built on **Supabase PostgreSQL** with strict **Row Level Security (RLS)** enabled across all 17 tables. Migrations are version-controlled under `supabase/migrations/`:

1. `0001_initial_schema.sql` — Core tables, foreign keys, check constraints, and `updated_at` triggers.
2. `0002_indexes.sql` — Targeted B-tree and partial indexes for catalog, order, reservation, payment, and webhook queries.
3. `0003_rls_and_security.sql` — RLS enablement, `public.is_admin()` `SECURITY DEFINER` function, `public.handle_new_user()` trigger, and table policies.

## Monetary & Inventory Conventions

- **Integer Paise**: All monetary columns (`price_paise`, `compare_at_price_paise`, `subtotal_paise`, `discount_paise`, `shipping_paise`, `total_paise`, `unit_price_paise`, `line_total_paise`, `amount_paise`) are stored as non-negative `integer` values in minor units (paise) to avoid floating-point rounding errors.
- **Variant-Level Inventory**: `product_variants` tracks `sku`, `size`, `color`, and `stock_quantity` (`>= 0`) per variant. `inventory_reservations` supports time-bounded checkout holds (`active`, `consumed`, `released`, `expired`) to prevent overselling.
- **Immutable Order Snapshots**: `order_items` stores `product_name`, `variant_size`, `variant_color`, `sku`, `unit_price_paise`, `quantity`, and `line_total_paise` at purchase time so later catalog edits never alter historical orders.

## Table Summary

| Domain | Tables |
| --- | --- |
| Identity & Access | `profiles`, `admin_users` |
| Catalog & Merchandising | `categories`, `collections`, `collection_products`, `products`, `product_images`, `product_variants` |
| Orders & Fulfillment | `orders`, `order_items`, `order_status_history`, `inventory_reservations` |
| Payments & Idempotency | `payments`, `payment_webhook_events` |
| Messaging & Config | `email_outbox`, `newsletter_subscribers`, `site_settings` |

## Row Level Security (RLS) Model

- **Zero RLS bypasses in client code**: RLS is enabled on every table.
- **Admin Authorization (`public.is_admin()`)**: Implemented as a `SECURITY DEFINER` function with `SET search_path = public, pg_temp` that checks `EXISTS (SELECT 1 FROM public.admin_users WHERE id = auth.uid())`. This avoids recursive RLS evaluation on `admin_users` and never trusts `user_metadata` or client claims.
- **Customer Profiles**: Authenticated users can read and update only their own `profiles` row (`auth.uid() = id`).
- **Authenticated Orders vs. Guest Orders**: Customers can `SELECT` only `orders` where `user_id IS NOT NULL AND auth.uid() = user_id`. Guest orders (`user_id IS NULL`) are never readable via public table queries and are protected by `guest_tracking_token_hash` for dedicated server-verified lookup.
- **Catalog Visibility**: Public (`anon` and `authenticated`) users can read only `is_active = true` categories, collections, products, and variants.
- **Operational Isolation**: `inventory_reservations`, `payments`, `payment_webhook_events`, and `email_outbox` have no public read or write policies.
