-- ZAVIA CASA — 0005_transactional_inventory_and_payments.sql
-- Concurrency-safe inventory reservation, atomic order creation, idempotent payment finalization,
-- late-payment reconciliation flagging, and safe reservation expiry restoration.

-- 1. Allow reconciliation_required status for late payments after reservation expiry
ALTER TABLE public.orders
  DROP CONSTRAINT IF EXISTS orders_order_status_check;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_order_status_check CHECK (
    order_status IN (
      'pending',
      'confirmed',
      'processing',
      'shipped',
      'delivered',
      'cancelled',
      'refunded',
      'reconciliation_required'
    )
  );

-- 2. RPC: Transactional Inventory Reservation + Order Creation
CREATE OR REPLACE FUNCTION public.create_order_with_reservations(
  p_idempotency_key text,
  p_order_number text,
  p_user_id uuid,
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_address_line1 text,
  p_landmark text,
  p_city text,
  p_district text,
  p_state text,
  p_postal_code text,
  p_guest_token_hash text,
  p_items jsonb,
  p_reservation_minutes integer DEFAULT 15
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_existing_order RECORD;
  v_variant_ids uuid[];
  v_expired RECORD;
  v_item RECORD;
  v_variant RECORD;
  v_subtotal_paise integer := 0;
  v_shipping_paise integer := 0;
  v_total_paise integer := 0;
  v_free_threshold integer := 99900;
  v_standard_shipping integer := 9900;
  v_shipping_cfg jsonb;
  v_order_id uuid;
  v_expires_at timestamptz;
BEGIN
  IF p_idempotency_key IS NULL OR length(trim(p_idempotency_key)) = 0 THEN
    RAISE EXCEPTION 'idempotency_key is required';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
  END IF;

  -- Idempotency check
  SELECT id, order_number, subtotal_paise, shipping_paise, total_paise, user_id
  INTO v_existing_order
  FROM public.orders
  WHERE idempotency_key = p_idempotency_key
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'is_duplicate', true,
      'order_id', v_existing_order.id,
      'order_number', v_existing_order.order_number,
      'subtotal_paise', v_existing_order.subtotal_paise,
      'shipping_paise', v_existing_order.shipping_paise,
      'total_paise', v_existing_order.total_paise
    );
  END IF;

  -- Collect requested variant IDs in deterministic sorted order
  SELECT array_agg(DISTINCT (elem ->> 'variant_id')::uuid ORDER BY (elem ->> 'variant_id')::uuid)
  INTO v_variant_ids
  FROM jsonb_array_elements(p_items) AS elem;

  -- First release any expired active reservations for these variants so stock is not blocked
  FOR v_expired IN
    WITH expired_rows AS (
      UPDATE public.inventory_reservations
      SET status = 'expired'
      WHERE variant_id = ANY(v_variant_ids)
        AND status = 'active'
        AND expires_at <= timezone('utc', now())
      RETURNING variant_id, quantity, order_id
    )
    SELECT variant_id, sum(quantity)::integer AS restore_qty
    FROM expired_rows
    GROUP BY variant_id
  LOOP
    UPDATE public.product_variants
    SET stock_quantity = stock_quantity + v_expired.restore_qty
    WHERE id = v_expired.variant_id;
  END LOOP;

  -- Lock variants in consistent sorted order (prevents deadlocks under concurrency)
  FOR v_item IN
    SELECT
      (elem ->> 'variant_id')::uuid AS variant_id,
      sum((elem ->> 'quantity')::integer)::integer AS quantity
    FROM jsonb_array_elements(p_items) AS elem
    GROUP BY (elem ->> 'variant_id')::uuid
    ORDER BY (elem ->> 'variant_id')::uuid ASC
  LOOP
    IF v_item.quantity IS NULL OR v_item.quantity <= 0 OR v_item.quantity > 20 THEN
      RAISE EXCEPTION 'Invalid item quantity for variant %', v_item.variant_id;
    END IF;

    SELECT
      pv.id,
      pv.product_id,
      pv.sku,
      pv.size,
      pv.color,
      pv.stock_quantity,
      pv.is_active AS variant_active,
      p.name AS product_name,
      p.price_paise,
      p.is_active AS product_active
    INTO v_variant
    FROM public.product_variants pv
    JOIN public.products p ON p.id = pv.product_id
    WHERE pv.id = v_item.variant_id
    FOR UPDATE OF pv;

    IF NOT FOUND OR NOT v_variant.variant_active OR NOT v_variant.product_active THEN
      RAISE EXCEPTION 'Variant % is unavailable', v_item.variant_id;
    END IF;

    IF v_variant.price_paise < 0 THEN
      RAISE EXCEPTION 'Invalid product price for variant %', v_item.variant_id;
    END IF;

    IF v_variant.stock_quantity < v_item.quantity THEN
      RAISE EXCEPTION 'Insufficient stock for % (% / %)', v_variant.product_name, v_variant.color, v_variant.size
        USING ERRCODE = 'P0002';
    END IF;

    UPDATE public.product_variants
    SET stock_quantity = stock_quantity - v_item.quantity
    WHERE id = v_variant.id;

    v_subtotal_paise := v_subtotal_paise + (v_variant.price_paise * v_item.quantity);
  END LOOP;

  -- Read configurable shipping rules
  SELECT value INTO v_shipping_cfg
  FROM public.site_settings
  WHERE key = 'shipping_config';

  IF v_shipping_cfg IS NOT NULL THEN
    v_free_threshold := COALESCE((v_shipping_cfg ->> 'free_shipping_threshold_paise')::integer, 99900);
    v_standard_shipping := COALESCE((v_shipping_cfg ->> 'standard_shipping_paise')::integer, 9900);
  END IF;

  IF v_subtotal_paise >= v_free_threshold THEN
    v_shipping_paise := 0;
  ELSE
    v_shipping_paise := v_standard_shipping;
  END IF;

  v_total_paise := v_subtotal_paise + v_shipping_paise;
  v_expires_at := timezone('utc', now()) + make_interval(mins => GREATEST(1, p_reservation_minutes));

  -- Create pending order
  INSERT INTO public.orders (
    order_number,
    user_id,
    customer_name,
    customer_email,
    customer_phone,
    shipping_address_line1,
    shipping_landmark,
    shipping_city,
    shipping_district,
    shipping_state,
    shipping_postal_code,
    shipping_country,
    subtotal_paise,
    discount_paise,
    shipping_paise,
    total_paise,
    payment_status,
    order_status,
    guest_tracking_token_hash,
    idempotency_key
  )
  VALUES (
    p_order_number,
    p_user_id,
    p_customer_name,
    p_customer_email,
    p_customer_phone,
    p_address_line1,
    p_landmark,
    p_city,
    p_district,
    p_state,
    p_postal_code,
    'IN',
    v_subtotal_paise,
    0,
    v_shipping_paise,
    v_total_paise,
    'pending',
    'pending',
    p_guest_token_hash,
    p_idempotency_key
  )
  RETURNING id INTO v_order_id;

  -- Insert immutable order_items + active inventory_reservations
  INSERT INTO public.order_items (
    order_id,
    product_id,
    variant_id,
    product_name,
    variant_size,
    variant_color,
    sku,
    unit_price_paise,
    quantity,
    line_total_paise
  )
  SELECT
    v_order_id,
    pv.product_id,
    pv.id,
    p.name,
    pv.size,
    pv.color,
    pv.sku,
    p.price_paise,
    agg.quantity,
    p.price_paise * agg.quantity
  FROM (
    SELECT
      (elem ->> 'variant_id')::uuid AS variant_id,
      sum((elem ->> 'quantity')::integer)::integer AS quantity
    FROM jsonb_array_elements(p_items) AS elem
    GROUP BY (elem ->> 'variant_id')::uuid
  ) AS agg
  JOIN public.product_variants pv ON pv.id = agg.variant_id
  JOIN public.products p ON p.id = pv.product_id;

  INSERT INTO public.inventory_reservations (
    variant_id,
    order_id,
    quantity,
    status,
    expires_at
  )
  SELECT
    (elem ->> 'variant_id')::uuid,
    v_order_id,
    sum((elem ->> 'quantity')::integer)::integer,
    'active',
    v_expires_at
  FROM jsonb_array_elements(p_items) AS elem
  GROUP BY (elem ->> 'variant_id')::uuid;

  INSERT INTO public.order_status_history (
    order_id,
    from_status,
    to_status,
    note,
    changed_by
  )
  VALUES (
    v_order_id,
    NULL,
    'pending',
    'Order created with active inventory reservation',
    p_user_id
  );

  IF p_user_id IS NOT NULL THEN
    DELETE FROM public.cart_items WHERE user_id = p_user_id;
  END IF;

  RETURN jsonb_build_object(
    'is_duplicate', false,
    'order_id', v_order_id,
    'order_number', p_order_number,
    'subtotal_paise', v_subtotal_paise,
    'shipping_paise', v_shipping_paise,
    'total_paise', v_total_paise
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_order_with_reservations(
  text, text, uuid, text, text, text, text, text, text, text, text, text, text, jsonb, integer
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_order_with_reservations(
  text, text, uuid, text, text, text, text, text, text, text, text, text, text, jsonb, integer
) TO service_role;

-- 3. RPC: Idempotent Payment Finalization (handles late payments safely)
CREATE OR REPLACE FUNCTION public.finalize_order_payment(
  p_order_id uuid,
  p_provider_order_id text,
  p_provider_payment_id text,
  p_amount_paise integer,
  p_currency text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order RECORD;
  v_active_valid_count integer := 0;
  v_total_res_count integer := 0;
BEGIN
  SELECT id, order_number, customer_email, customer_name, total_paise, payment_status, order_status
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order % not found', p_order_id;
  END IF;

  IF p_currency <> 'INR' OR p_amount_paise <> v_order.total_paise THEN
    RAISE EXCEPTION 'Payment amount or currency mismatch for order %', v_order.order_number;
  END IF;

  -- Idempotent if already finalized
  IF v_order.payment_status = 'paid' THEN
    RETURN jsonb_build_object(
      'status', 'already_paid',
      'order_number', v_order.order_number,
      'order_status', v_order.order_status
    );
  END IF;

  -- Lock all reservations for this order
  PERFORM 1
  FROM public.inventory_reservations
  WHERE order_id = p_order_id
  FOR UPDATE;

  SELECT
    count(*)::integer,
    count(*) FILTER (WHERE status = 'active' AND expires_at > timezone('utc', now()))::integer
  INTO v_total_res_count, v_active_valid_count
  FROM public.inventory_reservations
  WHERE order_id = p_order_id;

  -- Update payment record
  UPDATE public.payments
  SET
    provider_payment_id = p_provider_payment_id,
    status = 'captured'
  WHERE order_id = p_order_id
    AND provider_order_id = p_provider_order_id;

  IF NOT FOUND THEN
    INSERT INTO public.payments (
      order_id,
      provider,
      provider_order_id,
      provider_payment_id,
      amount_paise,
      currency,
      status
    )
    VALUES (
      p_order_id,
      'razorpay',
      p_provider_order_id,
      p_provider_payment_id,
      p_amount_paise,
      p_currency,
      'captured'
    );
  END IF;

  IF v_total_res_count > 0 AND v_active_valid_count = v_total_res_count THEN
    -- Valid active reservations: consume and confirm order
    UPDATE public.inventory_reservations
    SET status = 'consumed'
    WHERE order_id = p_order_id AND status = 'active';

    UPDATE public.orders
    SET payment_status = 'paid', order_status = 'confirmed'
    WHERE id = p_order_id;

    INSERT INTO public.order_status_history (order_id, from_status, to_status, note)
    VALUES (p_order_id, v_order.order_status, 'confirmed', 'Payment verified and reservations consumed');

    INSERT INTO public.email_outbox (recipient_email, template_key, subject, payload)
    VALUES (
      v_order.customer_email,
      'order_confirmation',
      'Order Confirmed — ' || v_order.order_number,
      jsonb_build_object(
        'order_number', v_order.order_number,
        'customer_name', v_order.customer_name,
        'total_paise', v_order.total_paise
      )
    );

    RETURN jsonb_build_object(
      'status', 'confirmed',
      'order_number', v_order.order_number,
      'order_status', 'confirmed'
    );
  ELSE
    -- Late payment after reservation expiry: flag for manual review/refund, never oversell
    UPDATE public.orders
    SET payment_status = 'paid', order_status = 'reconciliation_required'
    WHERE id = p_order_id;

    INSERT INTO public.order_status_history (order_id, from_status, to_status, note)
    VALUES (
      p_order_id,
      v_order.order_status,
      'reconciliation_required',
      'Payment captured after reservation expiry; flagged for manual review or refund'
    );

    RETURN jsonb_build_object(
      'status', 'reconciliation_required',
      'order_number', v_order.order_number,
      'order_status', 'reconciliation_required'
    );
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.finalize_order_payment(uuid, text, text, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_order_payment(uuid, text, text, integer, text) TO service_role;

-- 4. RPC: Atomic Payment Failure / Cancellation Stock Release
CREATE OR REPLACE FUNCTION public.mark_order_payment_failed(
  p_order_id uuid,
  p_provider_order_id text,
  p_reason text DEFAULT 'Payment failed or cancelled'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order RECORD;
  v_rel RECORD;
  v_released_count integer := 0;
BEGIN
  SELECT id, order_number, payment_status, order_status
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'not_found');
  END IF;

  IF v_order.payment_status = 'paid' THEN
    RETURN jsonb_build_object('status', 'already_paid');
  END IF;

  FOR v_rel IN
    WITH released AS (
      UPDATE public.inventory_reservations
      SET status = 'released'
      WHERE order_id = p_order_id AND status = 'active'
      RETURNING variant_id, quantity
    )
    SELECT variant_id, sum(quantity)::integer AS restore_qty
    FROM released
    GROUP BY variant_id
  LOOP
    UPDATE public.product_variants
    SET stock_quantity = stock_quantity + v_rel.restore_qty
    WHERE id = v_rel.variant_id;
    v_released_count := v_released_count + 1;
  END LOOP;

  UPDATE public.payments
  SET status = 'failed'
  WHERE order_id = p_order_id
    AND (p_provider_order_id IS NULL OR provider_order_id = p_provider_order_id)
    AND status <> 'captured';

  UPDATE public.orders
  SET payment_status = 'failed', order_status = 'cancelled'
  WHERE id = p_order_id AND payment_status <> 'paid';

  INSERT INTO public.order_status_history (order_id, from_status, to_status, note)
  VALUES (p_order_id, v_order.order_status, 'cancelled', p_reason);

  RETURN jsonb_build_object(
    'status', 'failed_and_released',
    'released_variants', v_released_count
  );
END;
$$;

REVOKE ALL ON FUNCTION public.mark_order_payment_failed(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mark_order_payment_failed(uuid, text, text) TO service_role;

-- 5. RPC: Scheduled Cleanup of Expired Reservations (never restores twice, never touches consumed)
CREATE OR REPLACE FUNCTION public.release_expired_reservations()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_row RECORD;
  v_order_id uuid;
  v_restored_reservations integer := 0;
  v_cancelled_orders integer := 0;
BEGIN
  CREATE TEMP TABLE IF NOT EXISTS _expired_batch (
    reservation_id uuid,
    variant_id uuid,
    order_id uuid,
    quantity integer
  ) ON COMMIT DROP;

  TRUNCATE _expired_batch;

  INSERT INTO _expired_batch (reservation_id, variant_id, order_id, quantity)
  SELECT id, variant_id, order_id, quantity
  FROM public.inventory_reservations
  WHERE status = 'active'
    AND expires_at <= timezone('utc', now())
  FOR UPDATE SKIP LOCKED;

  IF NOT EXISTS (SELECT 1 FROM _expired_batch) THEN
    RETURN jsonb_build_object('released_reservations', 0, 'cancelled_orders', 0);
  END IF;

  -- Transition active -> expired atomically
  UPDATE public.inventory_reservations ir
  SET status = 'expired'
  FROM _expired_batch eb
  WHERE ir.id = eb.reservation_id
    AND ir.status = 'active';

  GET DIAGNOSTICS v_restored_reservations = ROW_COUNT;

  -- Restore stock grouped by variant_id
  FOR v_row IN
    SELECT variant_id, sum(quantity)::integer AS restore_qty
    FROM _expired_batch
    GROUP BY variant_id
    ORDER BY variant_id
  LOOP
    UPDATE public.product_variants
    SET stock_quantity = stock_quantity + v_row.restore_qty
    WHERE id = v_row.variant_id;
  END LOOP;

  -- Cancel pending unpaid orders whose reservations expired
  FOR v_order_id IN
    SELECT DISTINCT order_id FROM _expired_batch
  LOOP
    UPDATE public.orders
    SET order_status = 'cancelled', payment_status = 'failed'
    WHERE id = v_order_id
      AND payment_status = 'pending'
      AND order_status = 'pending';

    IF FOUND THEN
      v_cancelled_orders := v_cancelled_orders + 1;
      INSERT INTO public.order_status_history (order_id, from_status, to_status, note)
      VALUES (v_order_id, 'pending', 'cancelled', 'Reservation expired before payment completion');
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'released_reservations', v_restored_reservations,
    'cancelled_orders', v_cancelled_orders
  );
END;
$$;

REVOKE ALL ON FUNCTION public.release_expired_reservations() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.release_expired_reservations() TO service_role;
