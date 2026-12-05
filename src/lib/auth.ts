import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { AuthenticationError, AuthorizationError } from "@/lib/errors";

/**
 * Returns the currently authenticated Supabase user (verified via auth.getUser()),
 * or null if not signed in or Supabase is not yet configured.
 */
export async function getAuthenticatedUser(): Promise<User | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey || !/^https?:\/\//.test(url)) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return user;
}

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
 * Never trusts user_metadata or client-side role claims.
 */
export async function isAdminUser(userId?: string): Promise<boolean> {
  const supabase = await createClient();
  const targetUserId = userId ?? (await getAuthenticatedUser())?.id;
  if (!targetUserId) {
    return false;
  }

  const { data: rpcResult, error: rpcError } = await supabase.rpc("is_admin");
  if (!rpcError && typeof rpcResult === "boolean") {
    return rpcResult;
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
}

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
 * Redirects unauthenticated users to /login instead of throwing during parallel SSR.
 */
export async function requireAdminPage(): Promise<User> {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/admin/login?redirectTo=/admin");
  }
  const admin = await isAdminUser(user.id);
  if (!admin) {
    redirect("/");
  }
  return user;
}
