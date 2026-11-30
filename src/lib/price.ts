// Display helpers only. Every amount comes from the server; nothing here decides
// what a customer pays.

export interface Pricing {
  regularPrice: number
  finalPrice: number
  discountAmount: number
  discountPercent: number
  hasDiscount: boolean
  discountType: "PERCENTAGE" | "FIXED" | null
  discountValue: number | null
  discountEndsAt: string | null
}

export function formatPrice(value: number | string | null | undefined): string {
  const amount = Number(value ?? 0)
  return `৳${amount.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`
}

export interface PriceSource {
  pricing?: Pricing | null
  regularPrice?: number | string | null
  price?: number | string | null
  salePrice?: number | string | null
}

export interface DisplayPrice {
  original: number
  final: number
  hasDiscount: boolean
  badge: string | null
}

/**
 * What to show for a product or variant. Uses the server's `pricing`, dropping a
 * discount that has ended since the data was fetched. Items saved before
 * `pricing` existed (wishlist) fall back to their stored prices.
 */
export function displayPrice(source: PriceSource, now: number = Date.now()): DisplayPrice {
  const { pricing } = source

  if (pricing) {
    const ended = pricing.discountEndsAt !== null && Date.parse(pricing.discountEndsAt) <= now
    const hasDiscount = pricing.hasDiscount && !ended
    return {
      original: pricing.regularPrice,
      final: hasDiscount ? pricing.finalPrice : pricing.regularPrice,
      hasDiscount,
      badge: !hasDiscount
        ? null
        : pricing.discountType === "FIXED"
          ? `SALE -${formatPrice(pricing.discountAmount)}`
          : `SALE -${pricing.discountPercent}%`,
    }
  }

  const original = Number(source.regularPrice ?? source.price ?? 0)
  const sale = source.salePrice != null ? Number(source.salePrice) : null
  const hasDiscount = sale !== null && sale < original
  return {
    original,
    final: hasDiscount ? sale : original,
    hasDiscount,
    badge: hasDiscount ? `SALE -${Math.round(((original - sale) / original) * 100)}%` : null,
  }
}
