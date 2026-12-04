import { requireAdminPage } from "@/lib/auth";
import { getShippingConfig } from "@/lib/catalog";
import { createAdminClient } from "@/lib/supabase/server";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";

export default async function AdminSettingsPage() {
  await requireAdminPage();
  const [shippingConfig, admin] = await Promise.all([
    getShippingConfig(),
    Promise.resolve(createAdminClient()),
  ]);

  const { data: outboxRows } = await admin
    .from("email_outbox")
    .select("id, recipient_email, template_key, status, attempts, last_error, created_at")
    .order("created_at", { ascending: false })
    .limit(20);

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Configuration
        </p>
        <h1 className="mt-1 font-serif text-3xl text-foreground">Settings</h1>
      </div>

      <AdminSettingsClient
        initialThresholdPaise={shippingConfig.freeShippingThresholdPaise}
        initialShippingPaise={shippingConfig.standardShippingPaise}
      />

      <section className="rounded-[8px] border border-border bg-cream-light p-5">
        <h2 className="font-serif text-xl text-foreground mb-3">
          Recent Email Outbox Activity
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border text-muted uppercase">
              <tr>
                <th className="py-2 pr-3">Recipient</th>
                <th className="py-2 pr-3">Template</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Attempts</th>
                <th className="py-2">Last Error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {!outboxRows || outboxRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-muted">
                    No email outbox records yet.
                  </td>
                </tr>
              ) : (
                outboxRows.map((row) => (
                  <tr key={row.id}>
                    <td className="py-2 pr-3">{row.recipient_email}</td>
                    <td className="py-2 pr-3">{row.template_key}</td>
                    <td className="py-2 pr-3 capitalize">{row.status}</td>
                    <td className="py-2 pr-3">{row.attempts}</td>
                    <td className="py-2 text-muted truncate max-w-xs">
                      {row.last_error || "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
