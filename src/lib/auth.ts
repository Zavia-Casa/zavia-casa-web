import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { AuthenticationError, AuthorizationError } from "@/lib/errors";

/**
 * Returns the currently authenticated Supabase user (verified via auth.getUser()),
 * memoized per server request via React.cache() to prevent duplicate auth roundtrips.
 */
export const getAuthenticatedUser = cache(async (): Promise<User | null> => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey || !/^https?:\/\//.test(url)) {
    return null;
  }

  await connection();
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return user;
});

/**
 * Requires an authenticated user; throws AuthenticationError otherwise.
 */
export async function requireAuthenticatedUser(): Promise<User> {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new AuthenticationError("Please sign in to continue.");
  }
  return user;
}

/**
 * Checks whether the current authenticated user is registered in public.admin_users.
 * Memoized per server request via React.cache(); never trusts user_metadata or client claims.
 */
export const isAdminUser = cache(async (userId?: string): Promise<boolean> => {
  await connection();
  const supabase = await createClient();
  const targetUserId = userId ?? (await getAuthenticatedUser())?.id;
  if (!targetUserId) {
    return false;
  }

  const { data, error } = await supabase
    .from("admin_users")
    .select("id")
    .eq("id", targetUserId)
    .maybeSingle();

  if (error || !data) {
    return false;
  }

  return true;
});

/**
 * Enforces server-side admin authorization via public.admin_users.
 */
export async function requireAdminUser(): Promise<User> {
  const user = await requireAuthenticatedUser();
  const admin = await isAdminUser(user.id);
  if (!admin) {
    throw new AuthorizationError("Administrator access is required.");
  }
  return user;
}

/**
 * Server-Component page guard for /admin/* routes.
 * Redirects unauthenticated users to /admin/login instead of throwing during parallel SSR.
 */
export async function requireAdminPage(): Promise<User> {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/admin/login");
  }
  const admin = await isAdminUser(user.id);
  if (!admin) {
    redirect("/");
  }
  return user;
}
