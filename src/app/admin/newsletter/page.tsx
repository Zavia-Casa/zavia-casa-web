import { Suspense } from "react";
import { requireAdminPage } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";

async function AdminNewsletterContent() {
  await requireAdminPage();
  const admin = createAdminClient();

  const { data: subscribers } = await admin
    .from("newsletter_subscribers")
    .select("id, email, status, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <div className="overflow-x-auto rounded-[8px] border border-border bg-cream-light">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-border bg-ivory/70 text-muted uppercase">
          <tr>
            <th className="p-3">Email</th>
            <th className="p-3">Status</th>
            <th className="p-3">Subscribed</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {!subscribers || subscribers.length === 0 ? (
            <tr>
              <td colSpan={3} className="p-8 text-center text-muted">
                No newsletter subscribers yet.
              </td>
            </tr>
          ) : (
            subscribers.map((sub) => (
              <tr key={sub.id}>
                <td className="p-3 font-medium">{sub.email}</td>
                <td className="p-3 capitalize">{sub.status}</td>
                <td className="p-3 text-muted">
                  {new Date(sub.created_at).toLocaleDateString("en-IN")}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminNewsletterPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Marketing
        </p>
        <h1 className="mt-1 font-serif text-3xl text-foreground">
          Newsletter Subscribers
        </h1>
      </div>

      <Suspense
        fallback={
          <div className="py-12 text-sm text-muted">Loading subscribers...</div>
        }
      >
        <AdminNewsletterContent />
      </Suspense>
    </div>
  );
}
