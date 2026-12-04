import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getPublicEnv, requireServerVar } from "@/lib/env";
import type { Database } from "@/types/database";

/**
 * Creates a request-scoped typed Supabase client for Server Components,
 * Server Actions, and Route Handlers using cookie-based auth.
 */
export async function createClient() {
  const cookieStore = await cookies();
  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY } = getPublicEnv();

  return createServerClient<Database>(
    NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // setAll may be invoked from a Server Component where mutating cookies is disallowed.
            // Session cookie refresh is handled in src/proxy.ts.
          }
        },
      },
    }
  );
}

/**
 * Creates a privileged typed Supabase client using the service role key.
 * Must only be used in trusted server-side workflows that explicitly bypass RLS.
 */
export function createAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error("createAdminClient must never be called in browser code.");
  }

  const { NEXT_PUBLIC_SUPABASE_URL } = getPublicEnv();
  const serviceRoleKey = requireServerVar("SUPABASE_SERVICE_ROLE_KEY");

  return createSupabaseClient<Database>(NEXT_PUBLIC_SUPABASE_URL, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
