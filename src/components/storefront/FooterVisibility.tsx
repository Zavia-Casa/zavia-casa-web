"use client";

import { usePathname } from "next/navigation";

export function FooterVisibility({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";

  if (isHome) {
    return <>{children}</>;
  }

  return (
    <>
      <div className="h-20 lg:hidden" aria-hidden="true" />
      <div className="hidden lg:block">{children}</div>
    </>
  );
}

