export type CouponState = "ACTIVE" | "INACTIVE" | "EXPIRED" | "SCHEDULED" | "EXHAUSTED"

const CONFIG: Record<CouponState, { label: string; bg: string; color: string }> = {
  ACTIVE: { label: "Active", bg: "#DCFCE7", color: "#166534" },
  INACTIVE: { label: "Inactive", bg: "#F3F4F6", color: "#6B7280" },
  EXPIRED: { label: "Expired", bg: "#FEE2E2", color: "#991B1B" },
  SCHEDULED: { label: "Scheduled", bg: "#EFF6FF", color: "#1D4ED8" },
  EXHAUSTED: { label: "Used up", bg: "#FFF7ED", color: "#9A3412" },
}

export function CouponStateBadge({ state }: { state: CouponState }) {
  const config = CONFIG[state]
  return (
    <span
      className="inline-flex items-center rounded-full px-2 py-0.5 font-medium whitespace-nowrap"
      style={{ fontSize: "11px", backgroundColor: config.bg, color: config.color }}
    >
      {config.label}
    </span>
  )
}
