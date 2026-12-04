# ZAVIA CASA — Administrator Provisioning Guide

Administrator access is **never** granted via `user_metadata`, client-side flags, or hardcoded credentials. An account is recognized as an administrator only when its `auth.users.id` UUID is present in `public.admin_users`.

## Step 1: Apply Database Migrations

Run the SQL files in `supabase/migrations/` in order via the Supabase CLI (`supabase db push`) or the **Supabase Dashboard → SQL Editor**:

1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_indexes.sql`
3. `supabase/migrations/0003_rls_and_security.sql`

## Step 2: Create the Administrator User in Supabase Auth

1. Open **Supabase Dashboard → Authentication → Users**.
2. Click **Add User → Create new user**.
3. Enter the administrator's email address and a strong password, and mark **Auto Confirm User** (recommended).
4. Copy the generated **User UID** (UUID) from the Users table.

## Step 3: Register the UUID in `public.admin_users`

In **Supabase Dashboard → SQL Editor**, execute the following parameterized-style insert using the exact UUID copied in Step 2:

```sql
INSERT INTO public.admin_users (id)
VALUES ('00000000-0000-0000-0000-000000000000')
ON CONFLICT (id) DO NOTHING;
```

> Replace `00000000-0000-0000-0000-000000000000` with the actual `auth.users.id` UUID.

## Step 4: Verify Admin Authorization

- `public.admin_users` has RLS enabled with no `INSERT`, `UPDATE`, or `DELETE` policies for `anon` or `authenticated` roles, so no client or API call can elevate privileges.
- Server-side code verifies admin access via `requireAdminUser()` in `src/lib/auth.ts`, which queries `public.admin_users` for the authenticated user's verified ID.
