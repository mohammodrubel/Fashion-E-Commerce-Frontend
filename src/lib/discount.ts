// Admin product discount form rules. The server repeats these checks and does
// the only calculation that affects a price.

export interface DiscountForm {
  enabled: boolean
  type: "PERCENTAGE" | "FIXED"
  value: string
  startsAt: string // datetime-local, empty = immediately
  endsAt: string // datetime-local, empty = no end
}

export const EMPTY_DISCOUNT: DiscountForm = {
  enabled: false,
  type: "PERCENTAGE",
  value: "",
  startsAt: "",
  endsAt: "",
}

export function validateDiscount(form: DiscountForm, basePrices: number[]): string | null {
  if (!form.enabled) return null
  const value = Number(form.value)

  if (!(value > 0)) return "Discount value must be greater than 0"
  if (form.type === "PERCENTAGE" && value > 100) return "Percentage discount cannot exceed 100"
  if (form.type === "FIXED" && value > Math.min(...basePrices)) {
    return "Fixed discount cannot exceed the product price (including the cheapest variant)"
  }
  if (form.startsAt && form.endsAt && new Date(form.endsAt) <= new Date(form.startsAt)) {
    return "Discount end date must be after the start date"
  }
  return null
}

// Illustration for the admin while typing.
export function previewDiscount(
  form: DiscountForm,
  price: number
): { original: number; final: number } | null {
  const value = Number(form.value)
  if (!form.enabled || !(price > 0) || !(value > 0)) return null
  const off = form.type === "PERCENTAGE" ? Math.round(price * value) / 100 : value
  return { original: price, final: Math.max(Math.round((price - off) * 100) / 100, 0) }
}
