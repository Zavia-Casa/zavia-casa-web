-- ZAVIA CASA — 0004_cart_checkout_extensions.sql
-- Adds shipping landmark/district, order idempotency key, authenticated cart_items table, and default shipping config.

-- 1. Extend orders with landmark, district, and idempotency_key
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS shipping_landmark text,
  ADD COLUMN IF NOT EXISTS shipping_district text,
  ADD COLUMN IF NOT EXISTS idempotency_key text UNIQUE;

-- 2. Authenticated Shopping Cart Items (guest carts persist in browser storage and merge on login)
CREATE TABLE IF NOT EXISTS public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity > 0 AND quantity <= 20),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, variant_id)
);

CREATE TRIGGER trg_cart_items_updated_at
  BEFORE UPDATE ON public.cart_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_cart_items_user_id
  ON public.cart_items (user_id);

-- 3. RLS for cart_items
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "cart_items_select_own"
  ON public.cart_items FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "cart_items_insert_own"
  ON public.cart_items FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "cart_items_update_own"
  ON public.cart_items FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "cart_items_delete_own"
  ON public.cart_items FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 4. Default configurable shipping rules (₹999 free-shipping threshold = 99900 paise)
INSERT INTO public.site_settings (key, value)
VALUES (
  'shipping_config',
  '{"free_shipping_threshold_paise": 99900, "standard_shipping_paise": 9900}'::jsonb
)
ON CONFLICT (key) DO NOTHING;
