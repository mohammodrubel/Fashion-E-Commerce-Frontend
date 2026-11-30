"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useDispatch, useSelector } from "react-redux"
import { ShoppingBag, Truck, Banknote, Check, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { SiteHeader } from "@/components/home/site-header"
import { SiteFooter } from "@/components/shared/footer"
import { Button } from "@/components/ui/button"
import { FormInput } from "@/components/auth/form-input"
import { CouponForm } from "@/components/cart/coupon-form"
import { PriceBreakdown } from "@/components/cart/price-summary"
import { PriceLine } from "@/components/shared/price"
import { useRequireAuth } from "@/lib/useRequireAuth"
import { useCartQuote } from "@/lib/useCartQuote"
import { createIdempotencyKeys, randomKey, validateShipping, type ShippingForm } from "@/lib/checkout"
import { formatPrice } from "@/lib/price"
import { getErrorMessage } from "@/lib/get-error-message"
import type { PaymentMethod } from "@/lib/order"
import { useGetMyAddressesQuery } from "@/redux/fetchers/address/addressApi"
import { useCreateOrderMutation } from "@/redux/fetchers/order/orderApi"
import { clearCartAfterOrder } from "@/redux/fetchers/cart/cartSlice"
import type { AppDispatch, RootState } from "@/redux/store"

interface SavedAddress {
  id: string
  fullName: string
  phone: string
  addressLine: string
  city: string
  district?: string | null
  postalCode?: string | null
  isDefault: boolean
}

const EMPTY_FORM: ShippingForm = {
  fullName: "",
  phone: "",
  addressLine: "",
  city: "",
  district: "",
  postalCode: "",
}

const EMPTY_ADDRESSES: SavedAddress[] = []

const PAYMENT_OPTIONS: { value: PaymentMethod; label: string; description: string }[] = [
  {
    value: "COD",
    label: "Cash on Delivery",
    description: "Pay with cash when your order arrives.",
  },
  {
    value: "EPS",
    label: "Pay Online (EPS)",
    description: "Cards, mobile banking and internet banking on the secure EPS page.",
  },
]

function toForm(a: SavedAddress): ShippingForm {
  return {
    fullName: a.fullName,
    phone: a.phone,
    addressLine: a.addressLine,
    city: a.city,
    district: a.district ?? "",
    postalCode: a.postalCode ?? "",
  }
}

function SelectedMark() {
  return (
    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
      <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
    </span>
  )
}

export default function CheckoutPage() {
  const { ready } = useRequireAuth()
  const router = useRouter()
  const dispatch = useDispatch<AppDispatch>()
  const items = useSelector((state: RootState) => state.cart.product)
  const totalQuantity = useSelector((state: RootState) => state.cart.totalQuantity)

  const { data: addressData } = useGetMyAddressesQuery(undefined, { skip: !ready })
  const addresses: SavedAddress[] = addressData?.data ?? EMPTY_ADDRESSES

  // undefined = nothing chosen yet (use the default/first saved address),
  // string = a saved address was picked, null = user is typing a custom one.
  const [pickedId, setPickedId] = useState<string | null | undefined>(undefined)
  const [customForm, setCustomForm] = useState<ShippingForm>(EMPTY_FORM)
  const [errors, setErrors] = useState<Partial<Record<keyof ShippingForm, string>>>({})
  const [shippingMethodId, setShippingMethodId] = useState<string | undefined>(undefined)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD")
  const [leaving, setLeaving] = useState(false)
  const [keys] = useState(() => createIdempotencyKeys(randomKey))

  const { quote, args, couponCode, isStale, isError, refetch } = useCartQuote(shippingMethodId)
  const [createOrder, { isLoading: isPlacing }] = useCreateOrderMutation()

  const selectedAddress =
    pickedId === null
      ? undefined
      : addresses.find((a) => a.id === pickedId) ??
        (pickedId === undefined ? addresses.find((a) => a.isDefault) ?? addresses[0] : undefined)
  const selectedAddressId = selectedAddress?.id ?? null
  const form: ShippingForm = selectedAddress ? toForm(selectedAddress) : customForm

  const couponRejected = Boolean(couponCode && quote?.coupon && !quote.coupon.applied)
  const canSubmit = Boolean(quote?.valid) && !couponRejected && !isStale && !isPlacing

  function update(field: keyof ShippingForm, value: string) {
    setCustomForm({ ...form, [field]: value })
    setPickedId(null)
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  function pickAddress(a: SavedAddress) {
    setPickedId(a.id)
    setErrors({})
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const next = validateShipping(form)
    setErrors(next)
    if (Object.keys(next).length) {
      toast.error("Please fix the highlighted fields.")
      return
    }
    if (!quote || !quote.shippingMethodId || !canSubmit) {
      toast.error(quote?.errors[0] ?? "Your order is not ready yet.")
      return
    }

    const order = {
      items: args.items,
      ...(couponCode ? { couponCode } : {}),
      shippingMethodId: quote.shippingMethodId,
      paymentMethod,
      shipping: {
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        addressLine: form.addressLine.trim(),
        city: form.city.trim(),
        district: form.district.trim() || undefined,
        postalCode: form.postalCode.trim() || undefined,
      },
    }

    try {
      const result = await createOrder({
        ...order,
        idempotencyKey: keys.keyFor(order),
        expectedTotal: quote.summary.total,
      }).unwrap()
      const { order: created, redirectUrl, paymentError } = result.data

      setLeaving(true)
      keys.reset()
      dispatch(clearCartAfterOrder())

      if (redirectUrl) {
        window.location.assign(redirectUrl)
        return
      }
      if (paymentError) toast.error(paymentError)
      else toast.success(`Order ${created.orderNumber} placed`)
      router.push(`/account/orders/${created.id}`)
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not place your order. Please try again."))
      // Prices, stock or the coupon may have changed: show the current state.
      refetch()
    }
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <SiteHeader />

      <div className="mx-auto w-full max-w-[1600px] px-6 md:px-10 py-10 md:py-14">
        <div className="text-breadcrumb text-muted-foreground flex items-center gap-1.5 mb-6">
          <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
          <span>/</span>
          <Link href="/cart" className="hover:text-foreground transition-colors">Cart</Link>
          <span>/</span>
          <span className="text-foreground">Checkout</span>
        </div>

        <h1 className="text-page-title text-foreground mb-10">Checkout</h1>

        {leaving ? (
          <div className="flex flex-col items-center justify-center gap-3 py-24 text-center" role="status">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" strokeWidth={1.5} />
            <p className="text-foreground font-body" style={{ fontSize: "14px" }}>
              Order placed. Taking you to the next step…
            </p>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <ShoppingBag className="w-8 h-8 text-muted-foreground mb-3" strokeWidth={1.5} />
            <p className="text-foreground font-body" style={{ fontSize: "14px" }}>Your cart is empty.</p>
            <Button render={<Link href="/shop" />} variant="outline" className="btn-label mt-4 h-9">
              Continue Shopping
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="flex flex-col md:flex-row gap-10">
            {/* Left — shipping + delivery + payment */}
            <div className="flex-1 min-w-0 space-y-10">
              {/* Shipping */}
              <section>
                <div className="flex items-center gap-2 mb-5">
                  <Truck className="h-4 w-4 text-foreground/70" strokeWidth={1.5} />
                  <p className="text-order-summary-heading text-foreground">Shipping Details</p>
                </div>

                {addresses.length > 0 && (
                  <div className="mb-6 grid grid-cols-1 gap-3 grid-3:grid-cols-2">
                    {addresses.map((a) => {
                      const active = selectedAddressId === a.id
                      return (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => pickAddress(a)}
                          aria-pressed={active}
                          className={`relative border p-4 text-left transition-colors ${
                            active ? "border-foreground" : "border-border hover:border-foreground/50"
                          }`}
                        >
                          {active && (
                            <span className="absolute right-3 top-3">
                              <SelectedMark />
                            </span>
                          )}
                          <p className="text-product-name text-foreground" style={{ fontSize: "14px" }}>
                            {a.fullName}
                            {a.isDefault && (
                              <span className="ml-2 text-muted-foreground" style={{ fontSize: "10px" }}>
                                DEFAULT
                              </span>
                            )}
                          </p>
                          <p className="text-filter-option mt-1 text-muted-foreground">{a.phone}</p>
                          <p className="text-filter-option text-muted-foreground">
                            {[a.addressLine, a.city, a.district, a.postalCode].filter(Boolean).join(", ")}
                          </p>
                        </button>
                      )
                    })}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-x-8 gap-y-6 grid-3:grid-cols-2">
                  <FormInput
                    label="Full Name"
                    value={form.fullName}
                    onChange={(e) => update("fullName", e.target.value)}
                    error={errors.fullName}
                    autoComplete="name"
                  />
                  <FormInput
                    label="Phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => update("phone", e.target.value)}
                    error={errors.phone}
                    autoComplete="tel"
                  />
                  <div className="grid-3:col-span-2">
                    <FormInput
                      label="Address"
                      value={form.addressLine}
                      onChange={(e) => update("addressLine", e.target.value)}
                      error={errors.addressLine}
                      autoComplete="street-address"
                    />
                  </div>
                  <FormInput
                    label="City"
                    value={form.city}
                    onChange={(e) => update("city", e.target.value)}
                    error={errors.city}
                    autoComplete="address-level2"
                  />
                  <FormInput
                    label="District"
                    value={form.district}
                    onChange={(e) => update("district", e.target.value)}
                    autoComplete="address-level1"
                  />
                  <FormInput
                    label="Postal Code"
                    value={form.postalCode}
                    onChange={(e) => update("postalCode", e.target.value)}
                    autoComplete="postal-code"
                  />
                </div>
              </section>

              {/* Delivery */}
              <section>
                <div className="flex items-center gap-2 mb-5">
                  <Truck className="h-4 w-4 text-foreground/70" strokeWidth={1.5} />
                  <p className="text-order-summary-heading text-foreground">Delivery Option</p>
                </div>
                {!quote ? (
                  <p className="text-filter-option text-muted-foreground">Loading delivery options…</p>
                ) : quote.shippingMethods.length === 0 ? (
                  <p role="alert" className="text-filter-option text-destructive">
                    No delivery options are available yet. Please contact us.
                  </p>
                ) : (
                  <div className="space-y-3" role="radiogroup" aria-label="Delivery option">
                    {quote.shippingMethods.map((method) => {
                      const active = (shippingMethodId ?? quote.shippingMethodId) === method.id
                      return (
                        <button
                          key={method.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setShippingMethodId(method.id)}
                          className={`flex w-full items-center justify-between gap-4 border p-4 text-left transition-colors ${
                            active ? "border-foreground" : "border-border hover:border-foreground/50"
                          }`}
                        >
                          <span className="min-w-0">
                            <span className="text-product-name block text-foreground" style={{ fontSize: "14px" }}>
                              {method.name}
                            </span>
                            <span className="text-filter-option mt-1 block text-muted-foreground">
                              {[method.zone, method.estimatedDays].filter(Boolean).join(" · ")}
                            </span>
                          </span>
                          <span className="flex items-center gap-3">
                            <span className="text-price text-foreground">{formatPrice(method.price)}</span>
                            {active ? <SelectedMark /> : <span className="h-4 w-4 rounded-full border border-border" />}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </section>

              {/* Payment */}
              <section>
                <div className="flex items-center gap-2 mb-5">
                  <Banknote className="h-4 w-4 text-foreground/70" strokeWidth={1.5} />
                  <p className="text-order-summary-heading text-foreground">Payment Method</p>
                </div>
                <div className="space-y-3" role="radiogroup" aria-label="Payment method">
                  {PAYMENT_OPTIONS.map((option) => {
                    const active = paymentMethod === option.value
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setPaymentMethod(option.value)}
                        className={`flex w-full items-center justify-between gap-4 border p-4 text-left transition-colors ${
                          active ? "border-foreground" : "border-border hover:border-foreground/50"
                        }`}
                      >
                        <span>
                          <span className="text-product-name block text-foreground" style={{ fontSize: "14px" }}>
                            {option.label}
                          </span>
                          <span className="text-filter-option mt-1 block text-muted-foreground">
                            {option.description}
                          </span>
                        </span>
                        {active ? <SelectedMark /> : <span className="h-4 w-4 shrink-0 rounded-full border border-border" />}
                      </button>
                    )
                  })}
                </div>
              </section>
            </div>

            {/* Right — order summary */}
            <aside className="w-full md:w-96 shrink-0">
              <div className="bg-white border border-border p-6 md:sticky md:top-40">
                <p className="text-order-summary-heading text-foreground mb-5">
                  Order Summary
                  <span className="ml-2 text-muted-foreground" style={{ fontSize: "12px" }}>
                    ({totalQuantity} {totalQuantity === 1 ? "item" : "items"})
                  </span>
                </p>

                <div className={`divide-y divide-border border-y border-border transition-opacity ${isStale ? "opacity-60" : ""}`}>
                  {quote?.items.map((item) => (
                    <div key={`${item.productId}::${item.sizeId ?? ""}::${item.colorId ?? ""}`} className="flex items-center gap-3 py-4">
                      <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-muted">
                        {item.image ? (
                          <Image src={item.image} alt={item.name} fill sizes="64px" className="object-cover" />
                        ) : null}
                        <span
                          className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center bg-primary px-1 text-primary-foreground"
                          style={{ fontSize: "9px", fontWeight: 600 }}
                        >
                          {item.quantity}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-product-name truncate text-foreground" style={{ fontSize: "14px" }}>
                          {item.name}
                        </p>
                        {(item.sizeName || item.colorName) && (
                          <p className="text-filter-option text-muted-foreground">
                            {[item.sizeName, item.colorName].filter(Boolean).join(" / ")}
                          </p>
                        )}
                        {item.error ? (
                          <p className="text-breadcrumb text-destructive">{item.error}</p>
                        ) : (
                          <p className="text-filter-option text-muted-foreground">
                            <PriceLine original={item.originalUnitPrice} final={item.unitPrice} /> × {item.quantity}
                          </p>
                        )}
                      </div>
                      {!item.error && (
                        <p className="text-price shrink-0 text-foreground">{formatPrice(item.lineTotal)}</p>
                      )}
                    </div>
                  ))}
                </div>

                <div className="my-5">
                  <CouponForm quoteArgs={args} appliedCode={couponCode} coupon={quote?.coupon ?? null} />
                </div>

                <div className={`mb-6 transition-opacity ${isStale ? "opacity-60" : ""}`} aria-busy={isStale}>
                  {quote ? (
                    <PriceBreakdown
                      summary={quote.summary}
                      couponCode={quote.coupon?.applied ? quote.coupon.code : null}
                    />
                  ) : (
                    <p className="text-filter-option text-muted-foreground">
                      {isError ? "Could not calculate your total." : "Calculating your total…"}
                    </p>
                  )}
                </div>

                {quote && !quote.valid && (
                  <ul role="alert" className="text-breadcrumb mb-4 space-y-1 text-destructive">
                    {quote.errors.map((message) => (
                      <li key={message}>{message}</li>
                    ))}
                  </ul>
                )}
                {couponRejected && (
                  <p role="alert" className="text-breadcrumb mb-4 text-destructive">
                    Remove the coupon to continue.
                  </p>
                )}
                {isError && (
                  <Button type="button" variant="outline" className="btn-label mb-3 w-full h-9" onClick={() => refetch()}>
                    Try Again
                  </Button>
                )}

                <Button type="submit" className="btn-label w-full h-10" disabled={!canSubmit}>
                  {isPlacing && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}
                  {paymentMethod === "EPS" ? "Continue to Payment" : "Place Order"}
                </Button>
                <Link
                  href="/cart"
                  className="link-text mt-4 block text-center text-muted-foreground underline underline-offset-4 hover:text-foreground"
                >
                  Back to cart
                </Link>
              </div>
            </aside>
          </form>
        )}
      </div>

      <SiteFooter />
    </main>
  )
}
