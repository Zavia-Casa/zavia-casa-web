-- Add optional unique Product Code to products for storefront display, search, and WhatsApp orders
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS product_code text;

CREATE UNIQUE INDEX IF NOT EXISTS idx_products_product_code_ci
  ON public.products (lower(trim(product_code)))
  WHERE product_code IS NOT NULL AND length(trim(product_code)) > 0;

CREATE INDEX IF NOT EXISTS idx_products_product_code
  ON public.products (product_code)
  WHERE product_code IS NOT NULL;
