import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, Scissors } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { chunkAddressSlips } from "@/lib/admin/order-rules";
import { getWhatsAppConfig } from "@/lib/whatsapp-server";
import { formatWhatsAppDisplay } from "@/lib/whatsapp";
import { PrintDocumentButton } from "@/components/admin/PrintDocumentButton";

const LABELS_PER_PAGE = 4;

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
  const [{ data: orders }, { data: itemRows }, whatsappConfig] =
    await Promise.all([
      orderIds.length > 0
        ? admin
            .from("orders")
            .select(
              "id, order_number, created_at, customer_name, customer_phone, customer_email, shipping_address_line1, shipping_landmark, shipping_city, shipping_district, shipping_state, shipping_postal_code, subtotal_paise, shipping_paise, total_paise, payment_status, order_status, courier_name, tracking_id"
            )
            .in("id", orderIds)
        : Promise.resolve({ data: [] }),
      orderIds.length > 0
        ? admin
            .from("order_items")
            .select(
              "order_id, product_id, product_name, variant_color, variant_size, sku, quantity, line_total_paise"
            )
            .in("order_id", orderIds)
        : Promise.resolve({ data: [] }),
      getWhatsAppConfig(),
    ]);

  const productIds = Array.from(
    new Set(
      (itemRows ?? [])
        .map((i) => i.product_id)
        .filter((id): id is string => Boolean(id))
    )
  );
  const productCodeById = new Map<string, string>();
  if (productIds.length > 0) {
    const { data: codeRows, error: codeErr } = await admin
      .from("products")
      .select("id, product_code")
      .in("id", productIds);
    if (!codeErr) {
      for (const row of codeRows ?? []) {
        if (row.product_code) productCodeById.set(row.id, row.product_code);
      }
    }
  }

  type PrintItem = {
    order_id: string;
    product_id: string | null;
    product_name: string;
    variant_color: string;
    variant_size: string;
    sku: string;
    quantity: number;
    line_total_paise: number;
  };
  const itemsByOrder = new Map<string, PrintItem[]>();
  for (const item of (itemRows ?? []) as PrintItem[]) {
    const list = itemsByOrder.get(item.order_id) ?? [];
    list.push(item);
    itemsByOrder.set(item.order_id, list);
  }

  const storePhone = whatsappConfig?.number
    ? formatWhatsAppDisplay(whatsappConfig.number)
    : null;

  const pages = chunkAddressSlips(orders ?? [], LABELS_PER_PAGE);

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
            {orders?.length ?? 0} shipping label
            {orders?.length === 1 ? "" : "s"} ({pages.length} A4 page
            {pages.length === 1 ? "" : "s"}, {LABELS_PER_PAGE} per page)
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
              className="mx-auto bg-white text-black border border-neutral-300 print:border-0 w-full max-w-[210mm] p-4 sm:p-6 print:h-[297mm] print:max-h-[297mm] print:p-[8mm] space-y-4 print:space-y-0 print:flex print:flex-col print:justify-between print:gap-1.5 print:break-after-page last:print:break-after-auto"
            >
              {pageOrders.map((order, labelIdx) => {
                const orderItems = itemsByOrder.get(order.id) ?? [];
                const courierLabel = (
                  order.courier_name || "INDIA POST PARCEL"
                ).toUpperCase();

                return (
                  <div
                    key={order.id}
                    className="break-inside-avoid space-y-2 print:space-y-1"
                  >
                    {labelIdx === 0 && (
                      <div className="flex items-center gap-2 text-[9px] tracking-[0.22em] text-neutral-500">
                        <Scissors className="h-3 w-3 shrink-0" />
                        <div className="zc-cut-line flex-1 h-0" />
                        <span className="uppercase shrink-0">
                          Cut Along Line
                        </span>
                        <div className="zc-cut-line flex-1 h-0" />
                      </div>
                    )}

                    {/* 4-Column Shipping Label */}
                    <div className="zc-label-box rounded-[6px] bg-white grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 min-h-[54mm] print:min-h-[55mm]">
                      {/* Column 1: Order Number & Courier */}
                      <div className="md:col-span-3 print:col-span-3 p-3.5 flex flex-col justify-between gap-3">
                        <div className="space-y-2">
                          <div>
                            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                              Order Number
                            </p>
                            <p className="text-sm font-bold tracking-tight text-black mt-0.5">
                              {order.order_number}
                            </p>
                          </div>

                          <div className="inline-block rounded-[4px] bg-black px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-wider text-white leading-tight">
                            {courierLabel}
                          </div>

                          {order.tracking_id && (
                            <p className="text-[10.5px] text-neutral-800 break-all">
                              <span className="text-neutral-500">AWB:</span>{" "}
                              <span className="font-mono font-semibold text-black">
                                {order.tracking_id}
                              </span>
                            </p>
                          )}
                        </div>

                        <p className="text-[9.5px] text-neutral-500">
                          {new Date(order.created_at).toLocaleDateString(
                            "en-IN",
                            {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            }
                          )}{" "}
                          · ZAVIA CASA
                        </p>
                      </div>

                      {/* Column 2: FROM */}
                      <div className="zc-label-col md:col-span-3 print:col-span-3 p-3.5 flex flex-col justify-between gap-3">
                        <div className="space-y-1">
                          <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-neutral-500">
                            From:
                          </p>
                          <p className="text-xs font-bold tracking-wide text-black">
                            ZAVIA CASA
                          </p>
                          <p className="text-[10.5px] leading-snug text-neutral-700">
                            Modest Luxury Apparel
                          </p>
                          <p className="text-[10.5px] leading-snug text-neutral-700">
                            India
                          </p>
                        </div>

                        <div className="zc-label-row-divider pt-1.5 text-[10.5px] font-bold text-black">
                          {storePhone ? `Ph: ${storePhone}` : "ZAVIA CASA"}
                        </div>
                      </div>

                      {/* Column 3: DELIVER TO */}
                      <div className="zc-label-col md:col-span-3 print:col-span-3 p-3.5 flex flex-col justify-between gap-3">
                        <div className="space-y-1">
                          <span className="zc-label-pill inline-block rounded-[3px] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-neutral-700">
                            Deliver To:
                          </span>
                          <p className="text-xs font-bold uppercase tracking-tight text-black pt-0.5 break-words">
                            {order.customer_name}
                          </p>
                          <div className="text-[10.5px] leading-snug text-neutral-800 break-words space-y-0.5">
                            <p>{order.shipping_address_line1}</p>
                            {order.shipping_landmark && (
                              <p className="text-neutral-600">
                                {order.shipping_landmark}
                              </p>
                            )}
                            <p className="font-semibold text-black">
                              {order.shipping_city}
                              {order.shipping_district
                                ? `, ${order.shipping_district}`
                                : ""}
                              , {order.shipping_state} -{" "}
                              {order.shipping_postal_code}
                            </p>
                            <p className="text-neutral-600">India</p>
                          </div>
                        </div>

                        <div className="zc-label-row-divider pt-1.5 text-[10.5px] font-bold text-black">
                          Ph: {order.customer_phone}
                        </div>
                      </div>

                      {/* Column 4: PACKED ITEMS (No Product Image) */}
                      <div className="zc-label-col md:col-span-3 print:col-span-3 p-3.5 flex flex-col justify-between gap-3">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-1 text-[9px] uppercase tracking-[0.12em]">
                            <span className="font-bold text-neutral-700">
                              Packed Items
                            </span>
                            <span className="text-neutral-400">
                              Box Contents
                            </span>
                          </div>

                          <div className="space-y-1.5">
                            {orderItems.map((item, idx) => {
                              const code = item.product_id
                                ? productCodeById.get(item.product_id)
                                : null;
                              return (
                                <div
                                  key={idx}
                                  className="zc-label-item-card rounded-[5px] px-2.5 py-2 space-y-1"
                                >
                                  <p className="text-[10.5px] font-semibold leading-tight text-black break-words">
                                    {item.product_name}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-1 text-[9.5px]">
                                    <span className="zc-label-pill rounded px-1.5 py-0.5 font-medium text-neutral-800">
                                      {item.variant_size}
                                    </span>
                                    <span className="zc-label-pill rounded px-1.5 py-0.5 text-neutral-700">
                                      {item.variant_color}
                                    </span>
                                    <span className="zc-label-qty-pill rounded px-1.5 py-0.5 font-bold text-black">
                                      QTY: {item.quantity}
                                    </span>
                                    {code && (
                                      <span className="zc-label-pill rounded px-1.5 py-0.5 font-medium text-neutral-800">
                                        {code}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <p className="text-right text-[8.5px] font-medium uppercase tracking-[0.18em] text-neutral-400">
                          Seal &amp; Deliver
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-[9px] tracking-[0.22em] text-neutral-500 pt-0.5">
                      <Scissors className="h-3 w-3 shrink-0" />
                      <div className="zc-cut-line flex-1 h-0" />
                      <span className="uppercase shrink-0">
                        Cut Along Line
                      </span>
                      <div className="zc-cut-line flex-1 h-0" />
                    </div>
                  </div>
                );
              })}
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
        .zc-cut-line {
          border-top: 1.5px dashed #737373 !important;
        }
        .zc-label-box {
          border: 1.5px solid #171717 !important;
        }
        .zc-label-col {
          border-top: 1px solid #d4d4d4 !important;
        }
        @media (min-width: 768px), print {
          .zc-label-col {
            border-top: 0 !important;
            border-left: 1px solid #d4d4d4 !important;
          }
        }
        .zc-label-row-divider {
          border-top: 1px solid #e5e5e5 !important;
        }
        .zc-label-item-card {
          border: 1px solid #d4d4d4 !important;
        }
        .zc-label-pill {
          border: 1px solid #d4d4d4 !important;
        }
        .zc-label-qty-pill {
          border: 1px solid #171717 !important;
        }
        @media print {
          @page {
            size: A4 portrait;
            margin: 0;
          }
          body {
            background: #ffffff !important;
            color: #000000 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `}</style>

      <Suspense
        fallback={
          <div className="py-12 text-sm text-muted">
            Preparing shipping labels...
          </div>
        }
      >
        <PrintAddressSlipsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
