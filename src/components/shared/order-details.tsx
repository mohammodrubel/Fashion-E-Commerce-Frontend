import Image from "next/image"
import { PriceBreakdown } from "@/components/cart/price-summary"
import { PriceLine } from "@/components/shared/price"
import { StatusBadge } from "@/components/shared/status-badge"
import { formatPrice } from "@/lib/price"
import { paymentMethodLabel, type OrderDetail } from "@/lib/order"

const dateTime = (value: string) =>
  new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })

export function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-xl border border-border/50 p-5">
      <h2
        className="font-semibold text-foreground mb-4 pb-3"
        style={{ fontSize: "14px", borderBottom: "1px solid var(--accent)" }}
      >
        {title}
      </h2>
      {children}
    </section>
  )
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1" style={{ fontSize: "12px" }}>
      <dt className="text-muted-foreground shrink-0">{label}</dt>
      <dd className="text-foreground text-right break-all">{value}</dd>
    </div>
  )
}

/** Order contents, totals, payment, delivery and history: customer and admin. */
export function OrderDetails({
  order,
  aside,
}: {
  order: OrderDetail
  // Extra panels (admin actions) shown above the summary.
  aside?: React.ReactNode
}) {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
      <div className="xl:col-span-2 space-y-5 min-w-0">
        <Panel title={`Items (${order.items.length})`}>
          <ul className="divide-y divide-border/60">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                <div className="relative h-16 w-13 shrink-0 overflow-hidden rounded bg-muted">
                  {item.image && (
                    <Image src={item.image} alt={item.productName} fill sizes="52px" className="object-cover" />
                  )}
                </div>
                <div className="flex-1 min-w-0" style={{ fontSize: "12px" }}>
                  <p className="font-medium text-foreground" style={{ fontSize: "13px" }}>
                    {item.productName}
                  </p>
                  <p className="text-muted-foreground">
                    {[item.sizeName, item.colorName, item.sku].filter(Boolean).join(" · ")}
                  </p>
                  <p className="text-foreground mt-0.5">
                    <PriceLine original={Number(item.originalUnitPrice)} final={Number(item.unitPrice)} /> ×{" "}
                    {item.quantity}
                  </p>
                  {Number(item.productDiscount) > 0 && (
                    <p className="text-emerald-700">
                      Product discount: -{formatPrice(Number(item.productDiscount) * item.quantity)}
                    </p>
                  )}
                  {Number(item.couponDiscount) > 0 && (
                    <p className="text-emerald-700">Coupon: -{formatPrice(item.couponDiscount)}</p>
                  )}
                </div>
                <p className="shrink-0 font-medium text-foreground" style={{ fontSize: "13px" }}>
                  {formatPrice(item.total)}
                </p>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Payment">
          <dl>
            <Field label="Method" value={paymentMethodLabel(order.paymentMethod)} />
            <Field label="Status" value={<StatusBadge status={order.paymentStatus} />} />
            {Number(order.refundedAmount) > 0 && (
              <Field label="Refunded" value={formatPrice(order.refundedAmount)} />
            )}
          </dl>
          {order.transactions.length > 0 && (
            <ul className="mt-3 space-y-3">
              {order.transactions.map((t) => (
                <li key={t.id} className="rounded-lg border border-border/50 p-3">
                  <dl>
                    <Field label="Transaction ID" value={<span className="font-mono">{t.merchantTransactionId}</span>} />
                    {t.gatewayTransactionId && (
                      <Field label="EPS reference" value={<span className="font-mono">{t.gatewayTransactionId}</span>} />
                    )}
                    <Field label="Amount" value={formatPrice(t.amount)} />
                    <Field label="Result" value={t.status} />
                    {t.financialEntity && <Field label="Paid with" value={t.financialEntity} />}
                    {t.failureReason && <Field label="Note" value={t.failureReason} />}
                    <Field label="Started" value={dateTime(t.createdAt)} />
                  </dl>
                </li>
              ))}
            </ul>
          )}
          {order.refunds.length > 0 && (
            <ul className="mt-3 space-y-1">
              {order.refunds.map((refund) => (
                <li key={refund.id} className="text-foreground" style={{ fontSize: "12px" }}>
                  Refund {formatPrice(refund.amount)} on {dateTime(refund.createdAt)}
                  {refund.reference ? ` · Ref ${refund.reference}` : ""}
                  {refund.reason ? ` · ${refund.reason}` : ""}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Order Tracking">
          <ol className="space-y-3">
            {order.history.map((entry) => (
              <li key={entry.id} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                <div style={{ fontSize: "12px" }}>
                  <p className="text-foreground font-medium">{entry.note ?? entry.status}</p>
                  <p className="text-muted-foreground">{dateTime(entry.createdAt)}</p>
                </div>
                <span className="ml-auto">
                  <StatusBadge status={entry.status} />
                </span>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      <div className="space-y-5">
        {aside}
        <Panel title="Summary">
          <PriceBreakdown summary={order} couponCode={order.couponCode} />
          {order.couponCode && (
            <p className="text-muted-foreground mt-3" style={{ fontSize: "12px" }}>
              Coupon <span className="font-mono font-semibold text-foreground">{order.couponCode}</span>
              {order.couponTitle ? ` — ${order.couponTitle}` : ""}
            </p>
          )}
        </Panel>

        <Panel title="Delivery">
          <div className="space-y-0.5 text-foreground" style={{ fontSize: "12px" }}>
            <p className="font-medium">{order.shippingName}</p>
            <p>{order.shippingPhone}</p>
            <p>
              {[order.shippingAddress, order.shippingCity, order.shippingDistrict, order.shippingPostalCode]
                .filter(Boolean)
                .join(", ")}
            </p>
            {order.shippingMethodName && <p className="text-muted-foreground">{order.shippingMethodName}</p>}
            {order.customerNote && <p className="text-muted-foreground">Note: {order.customerNote}</p>}
          </div>
        </Panel>
      </div>
    </div>
  )
}
