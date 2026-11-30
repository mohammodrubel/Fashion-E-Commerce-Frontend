import { formatPrice } from "@/lib/price"
import type { PriceSummary } from "@/lib/order"

type Money = number | string

// Works for both a live quote (numbers) and a stored order (decimal strings).
export function PriceBreakdown({
  summary,
  couponCode,
  shippingKnown = true,
}: {
  summary: { [K in keyof PriceSummary]: Money }
  couponCode?: string | null
  shippingKnown?: boolean
}) {
  const n = (value: Money) => Number(value)
  const rows: { label: string; value: string; saving?: boolean }[] = [
    { label: "Original total", value: formatPrice(summary.originalSubtotal) },
  ]

  if (n(summary.productDiscount) > 0) {
    rows.push({
      label: "Product discount",
      value: `-${formatPrice(summary.productDiscount)}`,
      saving: true,
    })
    rows.push({ label: "Subtotal", value: formatPrice(summary.subtotal) })
  }
  if (couponCode && n(summary.couponDiscount) > 0) {
    rows.push({
      label: `Coupon discount (${couponCode})`,
      value: `-${formatPrice(summary.couponDiscount)}`,
      saving: true,
    })
  }
  rows.push({
    label: "Shipping",
    value: shippingKnown ? formatPrice(summary.shippingCost) : "Calculated at checkout",
  })
  if (n(summary.shippingDiscount) > 0) {
    rows.push({
      label: "Shipping discount",
      value: `-${formatPrice(summary.shippingDiscount)}`,
      saving: true,
    })
  }

  return (
    <div>
      <dl className="space-y-2">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-3">
            <dt className="text-filter-option text-muted-foreground">{row.label}</dt>
            <dd className={row.saving ? "text-price text-emerald-700" : "text-price text-foreground"}>
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
        <span className="text-foreground font-editorial font-semibold" style={{ fontSize: "16px" }}>
          {shippingKnown ? "Total payable" : "Total"}
        </span>
        <span className="text-total-price text-foreground">{formatPrice(summary.total)}</span>
      </div>
    </div>
  )
}
