import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, FileText } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { PrintDocumentButton } from "@/components/admin/PrintDocumentButton";
import { formatMoney } from "@/lib/utils";

type InvoiceItem = {
  order_id: string;
  product_id: string | null;
  product_name: string;
  variant_color: string;
  variant_size: string;
  sku: string;
  unit_price_paise: number;
  quantity: number;
  line_total_paise: number;
};

async function OrderInvoicesContent({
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
  const { data: rawOrders } =
    orderIds.length > 0
      ? await admin
          .from("orders")
          .select(
            "id, order_number, created_at, customer_name, customer_phone, customer_email, shipping_address_line1, shipping_landmark, shipping_city, shipping_district, shipping_state, shipping_postal_code, subtotal_paise, shipping_paise, discount_paise, total_paise, payment_status, order_status, courier_name, tracking_id"
          )
          .in("id", orderIds)
          .order("created_at", { ascending: false })
      : { data: [] };

  const orders = rawOrders ?? [];
  const foundIds = orders.map((o) => o.id);

  const [{ data: itemRows }, { data: paymentRows }] =
    foundIds.length > 0
      ? await Promise.all([
          admin
            .from("order_items")
            .select(
              "order_id, product_id, product_name, variant_color, variant_size, sku, unit_price_paise, quantity, line_total_paise"
            )
            .in("order_id", foundIds),
          admin
            .from("payments")
            .select("order_id, provider, provider_payment_id, status")
            .in("order_id", foundIds),
        ])
      : [{ data: [] }, { data: [] }];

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

  const itemsByOrder = new Map<string, InvoiceItem[]>();
  for (const item of (itemRows ?? []) as InvoiceItem[]) {
    const list = itemsByOrder.get(item.order_id) ?? [];
    list.push(item);
    itemsByOrder.set(item.order_id, list);
  }

  const paymentByOrder = new Map<
    string,
    { provider: string; ref: string | null }
  >();
  for (const p of paymentRows ?? []) {
    if (!paymentByOrder.has(p.order_id)) {
      paymentByOrder.set(p.order_id, {
        provider: p.provider,
        ref: p.provider_payment_id,
      });
    }
  }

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
            {orders.length} invoice{orders.length === 1 ? "" : "s"} ready to
            print
          </span>
        </div>

        <PrintDocumentButton />
      </div>

      {orders.length === 0 ? (
        <div className="rounded-[8px] border border-border bg-cream-light p-10 text-center space-y-2">
          <FileText className="mx-auto h-7 w-7 text-muted/60" strokeWidth={1.4} />
          <p className="text-sm text-muted">
            No valid orders selected for invoicing.
          </p>
          <Link
            href="/admin/orders"
            className="inline-block text-xs font-medium text-chocolate underline underline-offset-4"
          >
            Return to Orders
          </Link>
        </div>
      ) : (
        <div className="space-y-8 print:space-y-0">
          {orders.map((order) => {
            const orderItems = itemsByOrder.get(order.id) ?? [];
            const paymentInfo = paymentByOrder.get(order.id);

            return (
              <article
                key={order.id}
                className="mx-auto w-full max-w-[210mm] rounded-[6px] border border-neutral-300 bg-white p-6 sm:p-8 text-black print:rounded-none print:border-0 print:p-[12mm] print:break-after-page last:print:break-after-auto"
              >
                {/* Invoice Header */}
                <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-neutral-900 pb-4">
                  <div>
                    <p className="font-serif text-2xl sm:text-3xl tracking-[0.14em] text-black leading-none">
                      ZAVIA CASA
                    </p>
                    <p className="mt-1.5 text-[10px] uppercase tracking-[0.22em] text-neutral-500">
                      Modest Luxury Apparel
                    </p>
                  </div>

                  <div className="text-right space-y-0.5">
                    <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-neutral-800">
                      Order Invoice
                    </p>
                    <p className="text-sm font-bold text-black">
                      #{order.order_number}
                    </p>
                    <p className="text-xs text-neutral-600">
                      Date:{" "}
                      <span className="font-medium text-black">
                        {new Date(order.created_at).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </p>
                  </div>
                </header>

                {/* Customer & Dispatch Details */}
                <section className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-8 border-b border-neutral-300 py-5 text-xs">
                  <div>
                    <p className="border-b border-neutral-200 pb-1.5 mb-2.5 text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-500">
                      Billed &amp; Shipped To
                    </p>
                    <div className="space-y-1 text-neutral-800">
                      <p className="text-sm font-bold text-black">
                        {order.customer_name}
                      </p>
                      <p>
                        <span className="text-neutral-500">Phone:</span>{" "}
                        <span className="font-medium text-black">
                          {order.customer_phone}
                        </span>
                      </p>
                      {order.customer_email && (
                        <p>
                          <span className="text-neutral-500">Email:</span>{" "}
                          <span>{order.customer_email}</span>
                        </p>
                      )}
                      <div className="pt-1.5 leading-relaxed">
                        <p>{order.shipping_address_line1}</p>
                        {order.shipping_landmark && (
                          <p className="text-neutral-600">
                            Landmark: {order.shipping_landmark}
                          </p>
                        )}
                        <p>
                          {order.shipping_city}
                          {order.shipping_district
                            ? `, ${order.shipping_district}`
                            : ""}
                        </p>
                        <p className="font-semibold text-black">
                          {order.shipping_state} — PIN:{" "}
                          {order.shipping_postal_code}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <p className="border-b border-neutral-200 pb-1.5 mb-2.5 text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-500">
                      Order &amp; Dispatch Info
                    </p>
                    <dl className="divide-y divide-dotted divide-neutral-200">
                      <div className="flex items-center justify-between gap-4 py-1.5">
                        <dt className="text-neutral-600">Order Status</dt>
                        <dd className="font-semibold capitalize text-black">
                          {order.order_status.replaceAll("_", " ")}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4 py-1.5">
                        <dt className="text-neutral-600">Payment</dt>
                        <dd className="font-semibold capitalize text-black">
                          {order.payment_status}
                          {paymentInfo?.provider
                            ? ` (${paymentInfo.provider})`
                            : ""}
                        </dd>
                      </div>
                      {paymentInfo?.ref && (
                        <div className="flex items-center justify-between gap-4 py-1.5">
                          <dt className="text-neutral-600">Payment Ref</dt>
                          <dd className="font-medium text-black">
                            {paymentInfo.ref}
                          </dd>
                        </div>
                      )}
                      {order.courier_name && (
                        <div className="flex items-center justify-between gap-4 py-1.5">
                          <dt className="text-neutral-600">Courier</dt>
                          <dd className="font-semibold text-black">
                            {order.courier_name}
                          </dd>
                        </div>
                      )}
                      {order.tracking_id && (
                        <div className="flex items-center justify-between gap-4 py-1.5">
                          <dt className="text-neutral-600">Tracking ID</dt>
                          <dd className="font-mono font-semibold text-black">
                            {order.tracking_id}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>
                </section>

                {/* Line Items */}
                <section className="pt-5">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-y border-neutral-800 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-700">
                        <th className="py-2.5 pr-3 w-8">#</th>
                        <th className="py-2.5 pr-4">Product Description</th>
                        <th className="py-2.5 px-3 text-right whitespace-nowrap">
                          Unit Price
                        </th>
                        <th className="py-2.5 px-3 text-center w-14">Qty</th>
                        <th className="py-2.5 pl-3 text-right whitespace-nowrap">
                          Amount
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                      {orderItems.map((item, idx) => {
                        const code = item.product_id
                          ? productCodeById.get(item.product_id)
                          : null;
                        return (
                          <tr key={idx}>
                            <td className="py-3 pr-3 text-neutral-500 align-top tabular-nums">
                              {idx + 1}
                            </td>
                            <td className="py-3 pr-4 align-top">
                              <p className="font-semibold text-black">
                                {item.product_name}
                              </p>
                              <p className="mt-1 text-[11px] text-neutral-600">
                                {item.variant_color} / {item.variant_size} ·
                                SKU: {item.sku}
                                {code ? (
                                  <span className="font-semibold text-black">
                                    {" "}
                                    · Code: {code}
                                  </span>
                                ) : null}
                              </p>
                            </td>
                            <td className="py-3 px-3 text-right text-neutral-700 align-top tabular-nums whitespace-nowrap">
                              {formatMoney(item.unit_price_paise, "INR")}
                            </td>
                            <td className="py-3 px-3 text-center font-medium text-black align-top tabular-nums">
                              {item.quantity}
                            </td>
                            <td className="py-3 pl-3 text-right font-semibold text-black align-top tabular-nums whitespace-nowrap">
                              {formatMoney(item.line_total_paise, "INR")}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </section>

                {/* Totals */}
                <section className="flex justify-end pt-4">
                  <div className="w-full sm:w-72 print:w-72 text-xs tabular-nums">
                    <div className="flex justify-between py-1.5 border-b border-neutral-200 text-neutral-600">
                      <span>Subtotal</span>
                      <span className="font-medium text-black">
                        {formatMoney(order.subtotal_paise, "INR")}
                      </span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-neutral-200 text-neutral-600">
                      <span>Shipping</span>
                      <span className="font-medium text-black">
                        {order.shipping_paise === 0
                          ? "Free"
                          : formatMoney(order.shipping_paise, "INR")}
                      </span>
                    </div>
                    {order.discount_paise > 0 && (
                      <div className="flex justify-between py-1.5 border-b border-neutral-200 text-neutral-700">
                        <span>Discount</span>
                        <span className="font-medium text-black">
                          -{formatMoney(order.discount_paise, "INR")}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between py-2.5 border-t border-b-2 border-neutral-900 text-sm font-bold text-black">
                      <span>Grand Total</span>
                      <span>{formatMoney(order.total_paise, "INR")}</span>
                    </div>
                  </div>
                </section>

                {/* Footer */}
                <footer className="mt-8 border-t border-neutral-300 pt-4 flex flex-col sm:flex-row print:flex-row items-center justify-between gap-2 text-[11px] text-neutral-600">
                  <p className="font-medium text-black">
                    Thank you for shopping with ZAVIA CASA.
                  </p>
                  <p>This is a computer-generated order invoice.</p>
                </footer>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}

export default function OrderInvoicesPage({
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
            margin: 0;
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
            Preparing invoices...
          </div>
        }
      >
        <OrderInvoicesContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
