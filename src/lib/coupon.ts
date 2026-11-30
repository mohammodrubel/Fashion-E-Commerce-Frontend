import { formatPrice } from "./price"

export interface CouponAnnouncement {
  code: string
  title: string
  description: string | null
  discountType: "PERCENTAGE" | "FIXED"
  discountValue: number
  minPurchaseAmount: number
  maxDiscountAmount: number | null
  freeShipping: boolean
  expiresAt: string
  hasRestrictions: boolean
}

// The feed is already filtered by the server; this hides anything that expires
// while the page stays open.
export function liveAnnouncements(
  coupons: CouponAnnouncement[],
  now: number = Date.now()
): CouponAnnouncement[] {
  return coupons.filter((coupon) => Date.parse(coupon.expiresAt) > now)
}

export function offerText(coupon: CouponAnnouncement): string {
  const parts: string[] = []

  if (coupon.discountValue > 0) {
    parts.push(
      coupon.discountType === "PERCENTAGE"
        ? `${coupon.discountValue}% OFF`
        : `${formatPrice(coupon.discountValue)} OFF`
    )
  }
  if (coupon.freeShipping) parts.push(parts.length ? "+ Free Shipping" : "Free Shipping")
  if (coupon.hasRestrictions) parts.push("on selected items")
  if (coupon.minPurchaseAmount > 0) {
    parts.push(`on orders above ${formatPrice(coupon.minPurchaseAmount)}`)
  }
  if (coupon.discountType === "PERCENTAGE" && coupon.maxDiscountAmount) {
    parts.push(`(up to ${formatPrice(coupon.maxDiscountAmount)})`)
  }

  return parts.join(" ")
}

export function expiryText(expiresAt: string): string {
  return `Ends ${new Date(expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`
}

type ClipboardLike = { writeText: (text: string) => Promise<void> }

/**
 * Copies text, falling back to a hidden field where the Clipboard API is not
 * available (plain-http or older browsers). Resolves false if both fail.
 */
export async function copyText(
  text: string,
  clipboard: ClipboardLike | undefined = globalThis.navigator?.clipboard,
  doc: Document | undefined = globalThis.document
): Promise<boolean> {
  if (clipboard) {
    try {
      await clipboard.writeText(text)
      return true
    } catch {
      // fall through to the manual method
    }
  }
  if (!doc) return false

  const field = doc.createElement("textarea")
  field.value = text
  field.setAttribute("readonly", "")
  field.style.position = "fixed"
  field.style.opacity = "0"
  doc.body.appendChild(field)
  field.select()
  try {
    return doc.execCommand("copy")
  } catch {
    return false
  } finally {
    doc.body.removeChild(field)
  }
}
