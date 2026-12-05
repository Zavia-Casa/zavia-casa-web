-- ZAVIA CASA — 0010_transactional_ops_and_ci_sku.sql
-- 1. Enforce case-insensitive SKU uniqueness at the database level.
-- 2. Atomic order cancellation & inventory restoration RPC.
-- 3. Transactional product creation/editing RPC (product + images + variants + variant images).

-- ============================================================================
-- 1. Audit existing SKUs and enforce case-insensitive SKU uniqueness
-- ============================================================================
DO $$
DECLARE
  v_dups text;
BEGIN
  SELECT string_agg(norm_sku || ' (' || cnt || ')', ', ' ORDER BY norm_sku)
  INTO v_dups
  FROM (
    SELECT lower(trim(sku)) AS norm_sku, count(*) AS cnt
    FROM public.product_variants
    GROUP BY lower(trim(sku))
    HAVING count(*) > 1
  ) dup;

  IF v_dups IS NOT NULL THEN
    RAISE EXCEPTION 'Cannot create case-insensitive SKU unique index; duplicate SKUs exist: %', v_dups;
  END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_product_variants_sku_ci
  ON public.product_variants (lower(trim(sku)));

-- ============================================================================
-- 2. RPC: Atomic Admin Order Cancellation & Inventory Restoration
-- ============================================================================
CREATE OR REPLACE FUNCTION public.cancel_order_and_restore_inventory(
  p_order_id uuid,
  p_changed_by uuid DEFAULT NULL,
  p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order RECORD;
  v_rel RECORD;
  v_restored_variants integer := 0;
  v_restored_units integer := 0;
  v_note text;
BEGIN
  -- Lock the order row first (matches finalize_order_payment lock ordering)
  SELECT
    id,
    order_number,
    customer_name,
    customer_email,
    total_paise,
    order_status,
    payment_status,
    courier_name,
    tracking_id,
    tracking_url
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.'
      USING ERRCODE = 'P0002';
  END IF;

  -- Enforce allowed cancellation transitions
  IF v_order.order_status NOT IN (
    'pending',
    'confirmed',
    'processing',
    'shipped',
    'reconciliation_required'
  ) THEN
    RAISE EXCEPTION 'Invalid status transition from "%" to "cancelled".', v_order.order_status
      USING ERRCODE = 'P0001';
  END IF;

  -- Lock all reservations for this order in deterministic order
  PERFORM 1
  FROM public.inventory_reservations
  WHERE order_id = p_order_id
  ORDER BY variant_id ASC, id ASC
  FOR UPDATE;

  -- Transition active/consumed reservations to released and restore stock.
  -- Already released or expired reservations are never restored again.
  FOR v_rel IN
    WITH released AS (
      UPDATE public.inventory_reservations
      SET status = 'released'
      WHERE order_id = p_order_id
        AND status IN ('active', 'consumed')
      RETURNING variant_id, quantity
    )
    SELECT variant_id, sum(quantity)::integer AS restore_qty
    FROM released
    GROUP BY variant_id
    ORDER BY variant_id ASC
  LOOP
    PERFORM 1
    FROM public.product_variants
    WHERE id = v_rel.variant_id
    FOR UPDATE;

    UPDATE public.product_variants
    SET stock_quantity = stock_quantity + v_rel.restore_qty
    WHERE id = v_rel.variant_id;

    v_restored_variants := v_restored_variants + 1;
    v_restored_units := v_restored_units + v_rel.restore_qty;
  END LOOP;

  -- Update order status without falsely altering payment_status or payment records
  UPDATE public.orders
  SET order_status = 'cancelled'
  WHERE id = p_order_id;

  v_note := COALESCE(NULLIF(trim(p_note), ''), 'Status updated to cancelled');

  INSERT INTO public.order_status_history (
    order_id,
    from_status,
    to_status,
    note,
    changed_by
  )
  VALUES (
    p_order_id,
    v_order.order_status,
    'cancelled',
    v_note,
    p_changed_by
  );

  RETURN jsonb_build_object(
    'order_id', v_order.id,
    'order_number', v_order.order_number,
    'customer_name', v_order.customer_name,
    'customer_email', v_order.customer_email,
    'total_paise', v_order.total_paise,
    'from_status', v_order.order_status,
    'order_status', 'cancelled',
    'payment_status', v_order.payment_status,
    'courier_name', v_order.courier_name,
    'tracking_id', v_order.tracking_id,
    'tracking_url', v_order.tracking_url,
    'restored_variants', v_restored_variants,
    'restored_units', v_restored_units
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_order_and_restore_inventory(uuid, uuid, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_order_and_restore_inventory(uuid, uuid, text)
  TO service_role;

-- ============================================================================
-- 3. RPC: Transactional Product Creation and Editing
-- ============================================================================
CREATE OR REPLACE FUNCTION public.save_admin_product(
  p_product_id uuid,
  p_category_id uuid,
  p_name text,
  p_slug text,
  p_description text,
  p_price_paise integer,
  p_compare_at_price_paise integer,
  p_is_active boolean,
  p_is_featured boolean,
  p_images jsonb,
  p_variants jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_product_id uuid;
  v_previous_slug text := NULL;
  v_clean_name text := trim(COALESCE(p_name, ''));
  v_clean_slug text := lower(trim(COALESCE(p_slug, '')));
  v_clean_desc text := COALESCE(p_description, '');
  v_compare_paise integer := NULL;
  v_keep_image_ids uuid[];
  v_keep_variant_ids uuid[];
  v_del_variant RECORD;
  v_idx integer;
  v_img_idx integer;
  v_img jsonb;
  v_img_id uuid;
  v_var jsonb;
  v_var_id uuid;
  v_saved_variant_id uuid;
  v_sku text;
  v_size text;
  v_color text;
  v_stock integer;
  v_var_active boolean;
  v_var_images jsonb;
  v_keep_var_img_ids uuid[];
BEGIN
  IF length(v_clean_name) < 2 THEN
    RAISE EXCEPTION 'Product name must be at least 2 characters.' USING ERRCODE = 'P0001';
  END IF;

  IF length(v_clean_slug) < 1 THEN
    RAISE EXCEPTION 'Product slug is required.' USING ERRCODE = 'P0001';
  END IF;

  IF p_category_id IS NULL THEN
    RAISE EXCEPTION 'Category is required.' USING ERRCODE = 'P0001';
  END IF;

  IF p_price_paise IS NULL OR p_price_paise <= 0 THEN
    RAISE EXCEPTION 'Price must be a positive integer in paise.' USING ERRCODE = 'P0001';
  END IF;

  IF p_compare_at_price_paise IS NOT NULL AND p_compare_at_price_paise > 0 THEN
    IF p_compare_at_price_paise < p_price_paise THEN
      RAISE EXCEPTION 'Compare-at price must be greater than or equal to the selling price.' USING ERRCODE = 'P0001';
    END IF;
    v_compare_paise := p_compare_at_price_paise;
  END IF;

  IF p_images IS NULL OR jsonb_typeof(p_images) <> 'array' THEN
    RAISE EXCEPTION 'Product images must be an array.' USING ERRCODE = 'P0001';
  END IF;

  IF jsonb_array_length(p_images) > 5 THEN
    RAISE EXCEPTION 'Maximum 5 product images allowed.' USING ERRCODE = 'P0001';
  END IF;

  IF p_variants IS NULL OR jsonb_typeof(p_variants) <> 'array' OR jsonb_array_length(p_variants) = 0 THEN
    RAISE EXCEPTION 'At least one SKU / variant is required.' USING ERRCODE = 'P0001';
  END IF;

  IF jsonb_array_length(p_variants) > 100 THEN
    RAISE EXCEPTION 'Maximum 100 variants allowed per product.' USING ERRCODE = 'P0001';
  END IF;

  -- Check slug uniqueness
  IF EXISTS (
    SELECT 1
    FROM public.products
    WHERE slug = v_clean_slug
      AND (p_product_id IS NULL OR id <> p_product_id)
  ) THEN
    RAISE EXCEPTION 'A product with slug "%" already exists.', v_clean_slug
      USING ERRCODE = '23505';
  END IF;

  -- Upsert product
  IF p_product_id IS NOT NULL THEN
    SELECT slug INTO v_previous_slug
    FROM public.products
    WHERE id = p_product_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product not found.' USING ERRCODE = 'P0002';
    END IF;

    UPDATE public.products
    SET
      category_id = p_category_id,
      name = v_clean_name,
      slug = v_clean_slug,
      description = v_clean_desc,
      price_paise = p_price_paise,
      compare_at_price_paise = v_compare_paise,
      is_active = COALESCE(p_is_active, true),
      is_featured = COALESCE(p_is_featured, false)
    WHERE id = p_product_id;

    v_product_id := p_product_id;
  ELSE
    INSERT INTO public.products (
      category_id,
      name,
      slug,
      description,
      price_paise,
      compare_at_price_paise,
      is_active,
      is_featured
    )
    VALUES (
      p_category_id,
      v_clean_name,
      v_clean_slug,
      v_clean_desc,
      p_price_paise,
      v_compare_paise,
      COALESCE(p_is_active, true),
      COALESCE(p_is_featured, false)
    )
    RETURNING id INTO v_product_id;
  END IF;

  -- Sync general product_images (variant_id IS NULL)
  SELECT COALESCE(array_agg((elem ->> 'id')::uuid), ARRAY[]::uuid[])
  INTO v_keep_image_ids
  FROM jsonb_array_elements(p_images) AS elem
  WHERE NULLIF(trim(COALESCE(elem ->> 'id', '')), '') IS NOT NULL;

  DELETE FROM public.product_images
  WHERE product_id = v_product_id
    AND variant_id IS NULL
    AND NOT (id = ANY(v_keep_image_ids));

  FOR v_idx IN 0 .. (jsonb_array_length(p_images) - 1) LOOP
    v_img := p_images -> v_idx;
    v_img_id := NULLIF(trim(COALESCE(v_img ->> 'id', '')), '')::uuid;

    IF v_img_id IS NOT NULL THEN
      UPDATE public.product_images
      SET
        cloudinary_url = trim(v_img ->> 'cloudinary_url'),
        alt_text = COALESCE(NULLIF(trim(v_img ->> 'alt_text'), ''), v_clean_name),
        display_order = v_idx
      WHERE id = v_img_id
        AND product_id = v_product_id
        AND variant_id IS NULL;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Product image % not found.', v_img_id USING ERRCODE = 'P0002';
      END IF;
    ELSE
      INSERT INTO public.product_images (
        product_id,
        variant_id,
        cloudinary_url,
        alt_text,
        display_order
      )
      VALUES (
        v_product_id,
        NULL,
        trim(v_img ->> 'cloudinary_url'),
        COALESCE(NULLIF(trim(v_img ->> 'alt_text'), ''), v_clean_name),
        v_idx
      );
    END IF;
  END LOOP;

  -- Sync product_variants: deactivate historically referenced removed variants, delete unreferenced ones
  SELECT COALESCE(array_agg((elem ->> 'id')::uuid), ARRAY[]::uuid[])
  INTO v_keep_variant_ids
  FROM jsonb_array_elements(p_variants) AS elem
  WHERE NULLIF(trim(COALESCE(elem ->> 'id', '')), '') IS NOT NULL;

  FOR v_del_variant IN
    SELECT id
    FROM public.product_variants
    WHERE product_id = v_product_id
      AND NOT (id = ANY(v_keep_variant_ids))
    FOR UPDATE
  LOOP
    IF EXISTS (SELECT 1 FROM public.order_items WHERE variant_id = v_del_variant.id)
       OR EXISTS (SELECT 1 FROM public.inventory_reservations WHERE variant_id = v_del_variant.id) THEN
      UPDATE public.product_variants
      SET is_active = false
      WHERE id = v_del_variant.id;
    ELSE
      DELETE FROM public.product_variants
      WHERE id = v_del_variant.id;
    END IF;
  END LOOP;

  -- Upsert each variant and its variant-specific images
  FOR v_idx IN 0 .. (jsonb_array_length(p_variants) - 1) LOOP
    v_var := p_variants -> v_idx;
    v_var_id := NULLIF(trim(COALESCE(v_var ->> 'id', '')), '')::uuid;
    v_sku := trim(COALESCE(v_var ->> 'sku', ''));
    v_size := trim(COALESCE(v_var ->> 'size', ''));
    v_color := trim(COALESCE(v_var ->> 'color', ''));
    v_stock := (v_var ->> 'stock_quantity')::integer;
    v_var_active := COALESCE((v_var ->> 'is_active')::boolean, true);
    v_var_images := COALESCE(v_var -> 'images', '[]'::jsonb);

    IF length(v_sku) < 2 OR length(v_size) < 1 OR length(v_color) < 1 THEN
      RAISE EXCEPTION 'Each variant requires a valid SKU, size, and color.' USING ERRCODE = 'P0001';
    END IF;

    IF v_stock IS NULL OR v_stock < 0 THEN
      RAISE EXCEPTION 'Stock quantity must be a non-negative integer.' USING ERRCODE = 'P0001';
    END IF;

    IF jsonb_typeof(v_var_images) <> 'array' OR jsonb_array_length(v_var_images) > 5 THEN
      RAISE EXCEPTION 'Maximum 5 images allowed per variant.' USING ERRCODE = 'P0001';
    END IF;

    -- Case-insensitive SKU check across all variants
    IF EXISTS (
      SELECT 1
      FROM public.product_variants
      WHERE lower(trim(sku)) = lower(v_sku)
        AND (v_var_id IS NULL OR id <> v_var_id)
    ) THEN
      RAISE EXCEPTION 'SKU "%" is already assigned to another variant.', v_sku
        USING ERRCODE = '23505';
    END IF;

    IF v_var_id IS NOT NULL THEN
      UPDATE public.product_variants
      SET
        sku = v_sku,
        size = v_size,
        color = v_color,
        stock_quantity = v_stock,
        is_active = v_var_active
      WHERE id = v_var_id
        AND product_id = v_product_id;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Variant % not found for this product.', v_var_id USING ERRCODE = 'P0002';
      END IF;

      v_saved_variant_id := v_var_id;
    ELSE
      INSERT INTO public.product_variants (
        product_id,
        sku,
        size,
        color,
        stock_quantity,
        is_active
      )
      VALUES (
        v_product_id,
        v_sku,
        v_size,
        v_color,
        v_stock,
        v_var_active
      )
      RETURNING id INTO v_saved_variant_id;
    END IF;

    -- Sync variant-specific images
    SELECT COALESCE(array_agg((elem ->> 'id')::uuid), ARRAY[]::uuid[])
    INTO v_keep_var_img_ids
    FROM jsonb_array_elements(v_var_images) AS elem
    WHERE NULLIF(trim(COALESCE(elem ->> 'id', '')), '') IS NOT NULL;

    DELETE FROM public.product_images
    WHERE product_id = v_product_id
      AND variant_id = v_saved_variant_id
      AND NOT (id = ANY(v_keep_var_img_ids));

    FOR v_img_idx IN 0 .. (jsonb_array_length(v_var_images) - 1) LOOP
      v_img := v_var_images -> v_img_idx;
      v_img_id := NULLIF(trim(COALESCE(v_img ->> 'id', '')), '')::uuid;

      IF v_img_id IS NOT NULL THEN
        UPDATE public.product_images
        SET
          cloudinary_url = trim(v_img ->> 'cloudinary_url'),
          alt_text = COALESCE(NULLIF(trim(v_img ->> 'alt_text'), ''), v_clean_name || ' - ' || v_color || ' ' || v_size),
          display_order = v_img_idx
        WHERE id = v_img_id
          AND product_id = v_product_id
          AND variant_id = v_saved_variant_id;

        IF NOT FOUND THEN
          RAISE EXCEPTION 'Variant image % not found.', v_img_id USING ERRCODE = 'P0002';
        END IF;
      ELSE
        INSERT INTO public.product_images (
          product_id,
          variant_id,
          cloudinary_url,
          alt_text,
          display_order
        )
        VALUES (
          v_product_id,
          v_saved_variant_id,
          trim(v_img ->> 'cloudinary_url'),
          COALESCE(NULLIF(trim(v_img ->> 'alt_text'), ''), v_clean_name || ' - ' || v_color || ' ' || v_size),
          v_img_idx
        );
      END IF;
    END LOOP;
  END LOOP;

  RETURN jsonb_build_object(
    'id', v_product_id,
    'slug', v_clean_slug,
    'previous_slug', v_previous_slug
  );
END;
$$;

REVOKE ALL ON FUNCTION public.save_admin_product(
  uuid, uuid, text, text, text, integer, integer, boolean, boolean, jsonb, jsonb
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_admin_product(
  uuid, uuid, text, text, text, integer, integer, boolean, boolean, jsonb, jsonb
) TO service_role;
