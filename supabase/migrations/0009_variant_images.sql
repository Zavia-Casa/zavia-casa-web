-- ZAVIA CASA — 0009_variant_images.sql
-- Adds optional variant-level image gallery support to public.product_images
-- while preserving all existing general product images (variant_id IS NULL).

ALTER TABLE public.product_images
  ADD COLUMN IF NOT EXISTS variant_id uuid REFERENCES public.product_variants(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_product_images_variant_order
  ON public.product_images (variant_id, display_order)
  WHERE variant_id IS NOT NULL;

-- Enforce cross-product/variant integrity and max 5 images per gallery
CREATE OR REPLACE FUNCTION public.enforce_product_image_integrity()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_variant_product_id uuid;
  v_count integer;
BEGIN
  IF NEW.variant_id IS NOT NULL THEN
    SELECT product_id INTO v_variant_product_id
    FROM public.product_variants
    WHERE id = NEW.variant_id;

    IF v_variant_product_id IS NULL OR v_variant_product_id <> NEW.product_id THEN
      RAISE EXCEPTION 'Variant image must belong to the same product.';
    END IF;

    SELECT COUNT(*) INTO v_count
    FROM public.product_images
    WHERE variant_id = NEW.variant_id
      AND (TG_OP = 'INSERT' OR id <> NEW.id);

    IF v_count >= 5 THEN
      RAISE EXCEPTION 'A variant can have at most 5 images.';
    END IF;
  ELSE
    SELECT COUNT(*) INTO v_count
    FROM public.product_images
    WHERE product_id = NEW.product_id
      AND variant_id IS NULL
      AND (TG_OP = 'INSERT' OR id <> NEW.id);

    IF v_count >= 5 THEN
      RAISE EXCEPTION 'A product can have at most 5 general images.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_product_images_integrity ON public.product_images;
CREATE TRIGGER trg_product_images_integrity
  BEFORE INSERT OR UPDATE ON public.product_images
  FOR EACH ROW EXECUTE FUNCTION public.enforce_product_image_integrity();
