import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getAuthenticatedUser, isAdminUser } from "@/lib/auth";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminQueryProvider } from "@/components/admin/AdminQueryProvider";
import { AdminShellSkeleton } from "@/components/admin/AdminSkeletons";

export const metadata: Metadata = {
  title: {
    default: "Admin Console",
    template: "%s | ZAVIA CASA Admin",
  },
  robots: { index: false, follow: false },
};

async function AdminGuard({ children }: { children: React.ReactNode }) {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/admin/login?redirectTo=/admin");
  }

  const isAdmin = await isAdminUser(user.id);
  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-6">
        <div className="max-w-md rounded-[8px] border border-border bg-cream-light p-8 text-center">
          <h1 className="font-serif text-2xl text-foreground">
            Administrator Access Required
          </h1>
          <p className="mt-2 text-xs text-muted">
            Your account is not registered in the administrator access list.
          </p>
        </div>
      </div>
    );
  }

  const adminEmail = user.email ?? "Administrator";

  return (
    <AdminQueryProvider>
      <div className="zc-admin min-h-screen flex flex-col lg:flex-row bg-background text-foreground print:bg-white">
        <AdminSidebar adminEmail={adminEmail} />
        <div className="flex-1 min-w-0 flex flex-col">
          <AdminHeader adminEmail={adminEmail} />
          <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 print:p-0">
            {children}
          </main>
        </div>
      </div>
    </AdminQueryProvider>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AdminShellSkeleton />}>
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
