"use client";

import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { prefetchAdminRoute } from "@/lib/admin/queries";

const FREQUENT_ADMIN_ROUTES = ["/admin", "/admin/orders", "/admin/products"];

export function AdminQueryProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // 1 minute fresh window
            gcTime: 10 * 60 * 1000, // 10 minutes in-memory cache
            refetchOnWindowFocus: false,
            refetchOnReconnect: true,
            retry: 1,
          },
        },
      })
  );

  // Warm frequently accessed admin routes during browser idle time
  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    const warm = () => {
      for (const href of FREQUENT_ADMIN_ROUTES) {
        prefetchAdminRoute(queryClient, href);
      }
    };

    if (typeof win.requestIdleCallback === "function") {
      const id = win.requestIdleCallback(warm, { timeout: 1500 });
      return () => win.cancelIdleCallback?.(id);
    }

    const timer = window.setTimeout(warm, 600);
    return () => window.clearTimeout(timer);
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

