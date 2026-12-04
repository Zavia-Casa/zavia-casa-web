import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { chunkAddressSlips } from "@/lib/admin/order-rules";
import { PrintDocumentButton } from "@/components/admin/PrintDocumentButton";

async function PrintAddressSlipsContent({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  await requireAdminPage();
  const { ids } = await searchParams;
  const orderIds = (ids ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^[0-9a-f-]{36}$/i.test(s));

  const admin = createAdminClient();
  const { data: orders } =
    orderIds.length > 0
      ? await admin
          .from("orders")
          .select(
            "id, order_number, customer_name, customer_phone, shipping_address_line1, shipping_landmark, shipping_city, shipping_district, shipping_state, shipping_postal_code"
          )
          .in("id", orderIds)
      : { data: [] };

  const pages = chunkAddressSlips(orders ?? [], 8);

  return (
    <>
      <div className="print:hidden flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-chocolate"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Orders</span>
          </Link>
          <span className="text-xs text-muted">
            {orders?.length ?? 0} slip{orders?.length === 1 ? "" : "s"} (
            {pages.length} A4 page{pages.length === 1 ? "" : "s"})
          </span>
        </div>

        <PrintDocumentButton />
      </div>

      {pages.length === 0 ? (
        <div className="rounded-[8px] border border-border bg-cream-light p-10 text-center text-sm text-muted">
          No valid orders selected for printing.
        </div>
      ) : (
        <div className="space-y-8 print:space-y-0">
          {pages.map((pageOrders, pageIndex) => (
            <section
              key={pageIndex}
              className="mx-auto bg-white text-black border border-border print:border-0 w-full max-w-[210mm] min-h-[278mm] p-2 print:p-0 grid grid-cols-2 grid-rows-4 gap-2 print:break-after-page last:print:break-after-auto"
            >
              {pageOrders.map((order) => (
                <div
                  key={order.id}
                  className="border border-dashed border-neutral-500 p-3.5 flex flex-col justify-between break-inside-avoid overflow-hidden"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between border-b border-neutral-300 pb-1 text-[10px] uppercase tracking-wider text-neutral-600">
                      <span className="font-semibold text-black">
                        ZAVIA CASA
                      </span>
                      <span>Order #{order.order_number}</span>
                    </div>

                    <p className="text-xs font-semibold text-black break-words">
                      {order.customer_name}
                    </p>
                    <p className="text-[11px] font-medium text-neutral-800 break-words">
                      Ph: {order.customer_phone}
                    </p>

                    <div className="text-[11px] leading-snug text-neutral-900 break-words space-y-0.5 pt-0.5">
                      <p>{order.shipping_address_line1}</p>
                      {order.shipping_landmark && (
                        <p>Landmark: {order.shipping_landmark}</p>
                      )}
                      <p>
                        {order.shipping_city}
                        {order.shipping_district
                          ? `, ${order.shipping_district}`
                          : ""}
                      </p>
                      <p className="font-semibold">
                        {order.shipping_state} — PIN:{" "}
                        {order.shipping_postal_code}
                      </p>
                    </div>
                  </div>

                  <p className="text-[9px] text-neutral-500 pt-2 border-t border-dotted border-neutral-300">
                    If undelivered, return to ZAVIA CASA.
                  </p>
                </div>
              ))}
            </section>
          ))}
        </div>
      )}
    </>
  );
}

export default function PrintAddressSlipsPage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  return (
    <div className="space-y-6">
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 8mm;
          }
          body {
            background: #ffffff !important;
            color: #000000 !important;
          }
        }
      `}</style>

      <Suspense
        fallback={
          <div className="py-12 text-sm text-muted">
            Preparing address slips...
          </div>
        }
      >
        <PrintAddressSlipsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
