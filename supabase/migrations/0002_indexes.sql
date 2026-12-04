-- ZAVIA CASA — 0002_indexes.sql
-- Targeted performance indexes for catalog queries, order lookups, payments, reservations, and webhooks.

-- Categories & Collections
CREATE INDEX idx_categories_active_order
  ON public.categories (display_order)
  WHERE is_active = true;

CREATE INDEX idx_collections_active_order
  ON public.collections (display_order)
  WHERE is_active = true;

-- Products & Catalog
CREATE INDEX idx_products_active_created
  ON public.products (created_at DESC)
  WHERE is_active = true;

CREATE INDEX idx_products_category_active
  ON public.products (category_id, created_at DESC)
  WHERE is_active = true;

CREATE INDEX idx_products_featured_active
  ON public.products (created_at DESC)
  WHERE is_active = true AND is_featured = true;

CREATE INDEX idx_product_images_product_order
  ON public.product_images (product_id, display_order);

CREATE INDEX idx_product_variants_product_active
  ON public.product_variants (product_id)
  WHERE is_active = true;

-- Orders & Order Items
CREATE INDEX idx_orders_user_created
  ON public.orders (user_id, created_at DESC)
  WHERE user_id IS NOT NULL;

CREATE INDEX idx_orders_created_at
  ON public.orders (created_at DESC);

CREATE INDEX idx_orders_guest_token_hash
  ON public.orders (guest_tracking_token_hash)
  WHERE guest_tracking_token_hash IS NOT NULL;

CREATE INDEX idx_order_items_order_id
  ON public.order_items (order_id);

CREATE INDEX idx_order_status_history_order_created
  ON public.order_status_history (order_id, created_at DESC);

-- Inventory Reservations
CREATE INDEX idx_inventory_reservations_active_expires
  ON public.inventory_reservations (expires_at)
  WHERE status = 'active';

CREATE INDEX idx_inventory_reservations_variant_status
  ON public.inventory_reservations (variant_id, status);

CREATE INDEX idx_inventory_reservations_order_id
  ON public.inventory_reservations (order_id);

-- Payments & Webhooks
CREATE INDEX idx_payments_order_id
  ON public.payments (order_id);

CREATE INDEX idx_payments_provider_order_id
  ON public.payments (provider_order_id)
  WHERE provider_order_id IS NOT NULL;

CREATE INDEX idx_payments_provider_payment_id
  ON public.payments (provider_payment_id)
  WHERE provider_payment_id IS NOT NULL;

CREATE INDEX idx_payment_webhook_events_created_at
  ON public.payment_webhook_events (created_at DESC);

-- Email Outbox
CREATE INDEX idx_email_outbox_pending_scheduled
  ON public.email_outbox (scheduled_at)
  WHERE status = 'pending';
