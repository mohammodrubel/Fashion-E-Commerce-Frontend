import { cn } from "@/lib/utils"
import { STATUS_LABEL, STATUS_STYLE, type OrderStatus, type PaymentStatus } from "@/lib/order"

export function StatusBadge({ status }: { status: OrderStatus | PaymentStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 font-medium whitespace-nowrap",
        STATUS_STYLE[status]
      )}
      style={{ fontSize: "11px" }}
    >
      {STATUS_LABEL[status]}
    </span>
  )
}
