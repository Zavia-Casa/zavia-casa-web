-- Performance indexes for admin overview, order status filtering, and active variant stock checks.

CREATE INDEX IF NOT EXISTS idx_orders_payment_status
  ON public.orders (payment_status);

CREATE INDEX IF NOT EXISTS idx_orders_order_status_created
  ON public.orders (order_status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_product_variants_active_stock
  ON public.product_variants (is_active, stock_quantity);

