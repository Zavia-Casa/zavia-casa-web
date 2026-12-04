import { Suspense } from "react";
import { requireAdminPage } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";

async function AdminCustomersContent() {
  await requireAdminPage();
  const admin = createAdminClient();

  const [{ data: profiles }, { data: orders }] = await Promise.all([
    admin
      .from("profiles")
      .select("id, full_name, phone, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    admin
      .from("orders")
      .select("user_id")
      .not("user_id", "is", null)
      .limit(1000),
  ]);

  const orderCountByUser = new Map<string, number>();
  for (const o of orders ?? []) {
    if (o.user_id) {
      orderCountByUser.set(
        o.user_id,
        (orderCountByUser.get(o.user_id) ?? 0) + 1
      );
    }
  }

  return (
    <div className="overflow-x-auto rounded-[8px] border border-border bg-cream-light">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-border bg-ivory/70 text-muted uppercase">
          <tr>
            <th className="p-3">Customer</th>
            <th className="p-3">Phone</th>
            <th className="p-3">Orders</th>
            <th className="p-3">Joined</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {!profiles || profiles.length === 0 ? (
            <tr>
              <td colSpan={4} className="p-8 text-center text-muted">
                No registered customers yet.
              </td>
            </tr>
          ) : (
            profiles.map((p) => (
              <tr key={p.id}>
                <td className="p-3 font-medium">
                  {p.full_name || "Customer"}
                </td>
                <td className="p-3 text-muted">{p.phone || "—"}</td>
                <td className="p-3">{orderCountByUser.get(p.id) ?? 0}</td>
                <td className="p-3 text-muted">
                  {new Date(p.created_at).toLocaleDateString("en-IN")}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminCustomersPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Directory
        </p>
        <h1 className="mt-1 font-serif text-3xl text-foreground">Customers</h1>
      </div>

      <Suspense
        fallback={
          <div className="py-12 text-sm text-muted">Loading customers...</div>
        }
      >
        <AdminCustomersContent />
      </Suspense>
    </div>
  );
}
