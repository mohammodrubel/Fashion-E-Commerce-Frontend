import { Switch } from "@/components/ui/switch"
import { PriceLine } from "@/components/shared/price"
import type { DiscountForm } from "@/lib/discount"

const INPUT = "w-full px-3 py-2.5 rounded-lg border border-border/60 bg-white text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors"
const LABEL = "block font-medium text-foreground mb-1.5"

export function DiscountFields({
  value,
  onChange,
  preview,
}: {
  value: DiscountForm
  onChange: (next: DiscountForm) => void
  preview: { original: number; final: number } | null
}) {
  const set = (change: Partial<DiscountForm>) => onChange({ ...value, ...change })
  const percentage = value.type === "PERCENTAGE"

  return (
    <div className="bg-white rounded-xl border border-border/50 p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-semibold text-foreground" style={{ fontSize: "14px" }}>Product Discount</h2>
          <p className="text-muted-foreground mt-0.5" style={{ fontSize: "11px" }}>
            Applied automatically, before any coupon. The regular price is not changed.
          </p>
        </div>
        <Switch
          checked={value.enabled}
          onCheckedChange={(enabled) => set({ enabled })}
          aria-label="Enable product discount"
        />
      </div>

      {value.enabled && (
        <div className="mt-4 pt-4 space-y-4" style={{ borderTop: "1px solid var(--accent)" }}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="discount-type" className={LABEL} style={{ fontSize: "12px" }}>Discount Type</label>
              <select
                id="discount-type"
                value={value.type}
                onChange={(e) => set({ type: e.target.value as DiscountForm["type"] })}
                className={INPUT}
                style={{ fontSize: "13px" }}
              >
                <option value="PERCENTAGE">Percentage</option>
                <option value="FIXED">Fixed Amount</option>
              </select>
            </div>
            <div>
              <label htmlFor="discount-value" className={LABEL} style={{ fontSize: "12px" }}>
                {percentage ? "Discount (%)" : "Discount (৳)"}
              </label>
              <input
                id="discount-value"
                type="number" min="0" max={percentage ? 100 : undefined} step="0.01"
                value={value.value}
                onChange={(e) => set({ value: e.target.value })}
                className={INPUT}
                style={{ fontSize: "13px" }}
              />
            </div>
            <div>
              <label htmlFor="discount-start" className={LABEL} style={{ fontSize: "12px" }}>Start Date</label>
              <input
                id="discount-start"
                type="datetime-local"
                value={value.startsAt}
                onChange={(e) => set({ startsAt: e.target.value })}
                className={INPUT}
                style={{ fontSize: "13px" }}
              />
              <p className="mt-1 text-muted-foreground" style={{ fontSize: "11px" }}>Empty: starts now.</p>
            </div>
            <div>
              <label htmlFor="discount-end" className={LABEL} style={{ fontSize: "12px" }}>Expiration Date</label>
              <input
                id="discount-end"
                type="datetime-local"
                value={value.endsAt}
                onChange={(e) => set({ endsAt: e.target.value })}
                className={INPUT}
                style={{ fontSize: "13px" }}
              />
              <p className="mt-1 text-muted-foreground" style={{ fontSize: "11px" }}>Empty: no end date.</p>
            </div>
          </div>
          {preview && (
            <p className="text-foreground" style={{ fontSize: "13px" }}>
              Customers pay: <PriceLine original={preview.original} final={preview.final} className="font-semibold" />
            </p>
          )}
        </div>
      )}
    </div>
  )
}
