import { Suspense } from "react";
import { requireAdminPage } from "@/lib/auth";
import { fetchAdminOverviewData } from "@/lib/admin/overview";
import { AdminOverviewClient } from "@/components/admin/AdminOverviewClient";
import { AdminOverviewSkeleton } from "@/components/admin/AdminSkeletons";

async function AdminOverviewContent() {
  await requireAdminPage();
  const initialData = await fetchAdminOverviewData();
  return <AdminOverviewClient initialData={initialData} />;
}

export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<AdminOverviewSkeleton />}>
      <AdminOverviewContent />
    </Suspense>
  );
}
