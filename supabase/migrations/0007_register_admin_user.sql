-- ZAVIA CASA — 0007_register_admin_user.sql
-- Registers the manually provisioned Supabase Auth administrator UUID in public.admin_users.
-- Does not hardcode any credentials or create fake auth.users records.

INSERT INTO public.admin_users (id)
SELECT id
FROM auth.users
WHERE id = '7da30e10-edb6-4a9c-ac62-3e5ed3a7f27e'
ON CONFLICT (id) DO NOTHING;
