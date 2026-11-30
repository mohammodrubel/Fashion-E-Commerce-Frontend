import { cn } from "@/lib/utils"
import { formatPrice } from "@/lib/price"

// Struck-through original next to the price actually charged.
export function PriceLine({
  original,
  final,
  className,
}: {
  original: number
  final: number
  className?: string
}) {
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-1.5", className)}>
      {final < original && (
        <span className="text-muted-foreground line-through" style={{ fontSize: "0.85em" }}>
          {formatPrice(original)}
        </span>
      )}
      <span>{formatPrice(final)}</span>
    </span>
  )
}
