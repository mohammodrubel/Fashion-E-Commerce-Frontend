// Form state, validation and payload mapping for the admin coupon form. The
// server validates the same rules again.

export interface CouponFormState {
  code: string
  title: string
  description: string
  discountType: "PERCENTAGE" | "FIXED"
  discountValue: string
  minPurchaseAmount: string
  maxDiscountAmount: string
  startsAt: string // datetime-local
  expiresAt: string // datetime-local
  totalUsageLimit: string
  perCustomerLimit: string
  applicableProductIds: string[]
  applicableCategoryIds: string[]
  excludedProductIds: string[]
  excludedCategoryIds: string[]
  freeShipping: boolean
  isActive: boolean
}

export interface CouponPayload {
  code: string
  title: string
  description: string | null
  discountType: "PERCENTAGE" | "FIXED"
  discountValue: number
  minPurchaseAmount: number
  maxDiscountAmount: number | null
  startsAt: string
  expiresAt: string
  totalUsageLimit: number | null
  perCustomerLimit: number | null
  applicableProductIds: string[]
  applicableCategoryIds: string[]
  excludedProductIds: string[]
  excludedCategoryIds: string[]
  freeShipping: boolean
  isActive: boolean
}

export type CouponFormErrors = Partial<Record<keyof CouponFormState, string>>

// ISO timestamp -> value of a datetime-local input, in the viewer's timezone.
export function toLocalInput(iso: string | Date | null | undefined): string {
  if (!iso) return ""
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

export function fromLocalInput(value: string): string {
  return value ? new Date(value).toISOString() : ""
}

export function validateCoupon(form: CouponFormState): CouponFormErrors {
  const errors: CouponFormErrors = {}
  const number = (value: string) => (value.trim() === "" ? null : Number(value))
  const isAmount = (value: number | null) =>
    value === null || (Number.isFinite(value) && value >= 0)
  const isLimit = (value: number | null) =>
    value === null || (Number.isInteger(value) && value >= 1)

  if (!/^[A-Za-z0-9_-]{3,40}$/.test(form.code.trim())) {
    errors.code = "Use 3-40 letters, numbers, - or _."
  }
  if (form.title.trim().length < 2) errors.title = "Title is required."
  if (form.description.length > 500) errors.description = "Keep it under 500 characters."

  const value = number(form.discountValue) ?? 0
  if (!isAmount(value)) errors.discountValue = "Enter a valid amount."
  else if (value <= 0 && !form.freeShipping) {
    errors.discountValue = "Must be greater than 0 (or enable free shipping)."
  } else if (form.discountType === "PERCENTAGE" && value > 100) {
    errors.discountValue = "Percentage cannot exceed 100."
  }

  if (!isAmount(number(form.minPurchaseAmount))) {
    errors.minPurchaseAmount = "Enter a valid amount."
  }
  if (!isAmount(number(form.maxDiscountAmount))) {
    errors.maxDiscountAmount = "Enter a valid amount."
  }

  if (!form.startsAt) errors.startsAt = "Start date is required."
  if (!form.expiresAt) errors.expiresAt = "Expiration date is required."
  else if (form.startsAt && new Date(form.expiresAt) <= new Date(form.startsAt)) {
    errors.expiresAt = "Must be after the start date."
  }

  const total = number(form.totalUsageLimit)
  const perCustomer = number(form.perCustomerLimit)
  if (!isLimit(total)) errors.totalUsageLimit = "Whole number, 1 or more."
  if (!isLimit(perCustomer)) errors.perCustomerLimit = "Whole number, 1 or more."
  else if (total && perCustomer && perCustomer > total) {
    errors.perCustomerLimit = "Cannot exceed the total limit."
  }

  if (form.applicableProductIds.some((id) => form.excludedProductIds.includes(id))) {
    errors.excludedProductIds = "A product cannot be both applicable and excluded."
  }
  if (form.applicableCategoryIds.some((id) => form.excludedCategoryIds.includes(id))) {
    errors.excludedCategoryIds = "A category cannot be both applicable and excluded."
  }

  return errors
}

export function toCouponPayload(form: CouponFormState): CouponPayload {
  const optional = (value: string) => (value.trim() === "" ? null : Number(value))

  return {
    code: form.code.trim().toUpperCase(),
    title: form.title.trim(),
    description: form.description.trim() || null,
    discountType: form.discountType,
    discountValue: Number(form.discountValue || 0),
    minPurchaseAmount: Number(form.minPurchaseAmount || 0),
    maxDiscountAmount: optional(form.maxDiscountAmount),
    startsAt: fromLocalInput(form.startsAt),
    expiresAt: fromLocalInput(form.expiresAt),
    totalUsageLimit: optional(form.totalUsageLimit),
    perCustomerLimit: optional(form.perCustomerLimit),
    applicableProductIds: form.applicableProductIds,
    applicableCategoryIds: form.applicableCategoryIds,
    excludedProductIds: form.excludedProductIds,
    excludedCategoryIds: form.excludedCategoryIds,
    freeShipping: form.freeShipping,
    isActive: form.isActive,
  }
}
