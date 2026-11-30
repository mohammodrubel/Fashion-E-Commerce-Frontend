import type { PaymentMethod } from "./order"

export interface CartItemPayload {
  productId: string
  sizeId?: string
  colorId?: string
  quantity: number
}

export interface ShippingForm {
  fullName: string
  phone: string
  addressLine: string
  city: string
  district: string
  postalCode: string
}

export interface OrderPayload {
  items: CartItemPayload[]
  couponCode?: string
  shippingMethodId: string
  paymentMethod: PaymentMethod
  shipping: Omit<ShippingForm, "district" | "postalCode"> & {
    district?: string
    postalCode?: string
  }
  idempotencyKey: string
  expectedTotal?: number
}

// Only identifiers and quantities leave the browser: never prices.
export function toCartItems(
  lines: { id: string; sizeId?: string; colorId?: string; quantity: number }[]
): CartItemPayload[] {
  return lines.map((line) => ({
    productId: line.id,
    ...(line.sizeId ? { sizeId: line.sizeId } : {}),
    ...(line.colorId ? { colorId: line.colorId } : {}),
    quantity: line.quantity,
  }))
}

export function validateShipping(
  form: ShippingForm
): Partial<Record<keyof ShippingForm, string>> {
  const errors: Partial<Record<keyof ShippingForm, string>> = {}
  if (form.fullName.trim().length < 2) errors.fullName = "Full name is required."
  if (!/^[0-9+\-\s]{7,20}$/.test(form.phone.trim())) errors.phone = "Enter a valid phone number."
  if (form.addressLine.trim().length < 3) errors.addressLine = "Address is required."
  if (form.city.trim().length < 2) errors.city = "City is required."
  return errors
}

/**
 * One key per distinct checkout. Submitting the same cart and details again
 * (double click, retry after a dropped connection) reuses it, so the server
 * returns the first order instead of creating another.
 */
export function createIdempotencyKeys(random: () => string) {
  let signature = ""
  let key = ""

  return {
    keyFor(payload: Omit<OrderPayload, "idempotencyKey" | "expectedTotal">): string {
      const next = JSON.stringify(payload)
      if (next !== signature) {
        signature = next
        key = random()
      }
      return key
    },
    reset() {
      signature = ""
    },
  }
}

// crypto.randomUUID exists only on https and localhost.
export function randomKey(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`
  )
}
