-- ZAVIA CASA — 0008_grants_and_admin_registration.sql
-- Ensures schema/table privileges are granted for anon, authenticated, and service_role
-- (RLS policies from 0003 and 0004 still strictly govern row-level access),
-- and registers the provisioned administrator UUID in public.admin_users.

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Service role (server-only) full access for transactional RPCs, webhooks, and admin actions
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO service_role;

-- Public catalog & public settings (RLS restricts to active rows / public keys)
GRANT SELECT ON
  public.categories,
  public.collections,
  public.collection_products,
  public.products,
  public.product_images,
  public.product_variants,
  public.site_settings
TO anon, authenticated;

-- Authenticated customer data (RLS restricts to auth.uid())
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cart_items TO authenticated;
GRANT SELECT ON
  public.admin_users,
  public.orders,
  public.order_items,
  public.order_status_history
TO authenticated;

-- Register provisioned administrator UUID in public.admin_users
INSERT INTO public.admin_users (id)
SELECT id
FROM auth.users
WHERE id = '7da30e10-edb6-4a9c-ac62-3e5ed3a7f27e'
ON CONFLICT (id) DO NOTHING;
