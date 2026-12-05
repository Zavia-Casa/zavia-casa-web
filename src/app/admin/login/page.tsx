import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { Skeleton } from "@/components/ui/Skeleton";
import { getAuthenticatedUser, isAdminUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Admin Sign In | ZAVIA CASA",
  description: "Restricted administrator access for Zavia Casa.",
  robots: { index: false, follow: false },
};

async function AdminLoginContent({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  await connection();
  const user = await getAuthenticatedUser();
  if (user) {
    const isAdmin = await isAdminUser(user.id);
    if (isAdmin) {
      redirect("/admin");
    }
  }

  const { redirectTo } = await searchParams;
  return <AdminLoginForm redirectTo={redirectTo} />;
}

function AdminLoginFallback() {
  return (
    <div className="mt-6 space-y-4">
      <Skeleton className="h-10 w-full bg-beige" />
      <Skeleton className="h-10 w-full bg-beige" />
      <Skeleton className="h-10 w-full bg-beige" />
    </div>
  );
}

export default function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <div className="zc-page-enter w-full max-w-md rounded-[12px] bg-ivory p-7 sm:p-9 shadow-sm">
        <div className="flex justify-center mb-5">
          <Image
            src="/logo/logo.png"
            alt="ZAVIA CASA"
            width={1315}
            height={1197}
            priority
            sizes="112px"
            className="h-20 w-auto object-contain"
          />
        </div>

        <p className="text-[11px] uppercase tracking-[0.22em] text-muted text-center">
          Admin Console
        </p>
        <h1 className="mt-2 font-serif text-3xl font-normal text-foreground text-center">
          Administrator Sign In
        </h1>
        <p className="mt-2 text-xs text-muted text-center">
          Restricted area for authorized Zavia Casa staff.
        </p>

        <Suspense fallback={<AdminLoginFallback />}>
          <AdminLoginContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

